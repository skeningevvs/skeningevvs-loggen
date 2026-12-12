"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { antalSchema, balansdagSchema } from "./inventering";
import {
  lagerArtikelSchema,
  lagerArtikelTillDb,
  type LagerArtikelInput,
} from "./lager";
import { oraknade, sparaArtikel } from "./lager-db";
import { prisma } from "./prisma";
import {
  forstaFel,
  idSchema,
  medFelhantering,
  requireCompany,
  requireExistingCompany,
  type Fel,
} from "./server-hjalp";

// Skrivningar för årsinventeringen. Varje export blir en anropbar endpoint –
// läsningarna ligger i queries.ts.
//
// Allt som ändrar en inventering går genom iPagaende, som låser den och
// stannar om den är avslutad. Skriv aldrig till `inventering` eller
// `inventering_rad` vid sidan av den. Undantagen är deleteLagerArtikel, som
// tar samma lås, och deleteAccount, som tar bort allt.

const HITTADES_INTE = "Inventeringen hittades inte";
const AVSLUTAD = "Inventeringen är avslutad och kan inte ändras";
const ARTIKEL_SAKNAS = "Artikeln hittades inte";

type Last = { id: string; companyId: string; rattarId: string | null };

/** Ett fel som ska visas för användaren och som ångrar hela transaktionen. */
class Stopp extends Error {}

/** Låser en pågående inventering, kör fn i samma transaktion och ritar om. */
async function iPagaende<T>(
  inventeringId: unknown,
  meddelande: string,
  fn: (tx: Prisma.TransactionClient, inventering: Last) => Promise<T>,
  { ritaOm = true } = {},
): Promise<{ ok: true; data: T } | Fel> {
  const ctx = await requireExistingCompany();
  if ("error" in ctx) return ctx;

  const id = idSchema.safeParse(inventeringId);
  if (!id.success) return { ok: false, error: HITTADES_INTE };

  // sparaArtikel, för raknaNyArtikel: artikelnumret kan redan finnas i lagret
  const sparat = await sparaArtikel(meddelande, async () => {
    try {
      const data = await prisma.$transaction(
        async (tx) => {
          // Lås raden (FOR UPDATE) innan något läses. Annars kan ett antal
          // sparas från telefonen i samma stund som inventeringen avslutas på
          // datorn, och hamna i en inventering som ska vara låst.
          const [rad] = await tx.$queryRaw<
            (Last & { avslutad: Date | null })[]
          >`
            SELECT id, "companyId", "rattarId", avslutad FROM inventering
            WHERE id = ${id.data} AND "companyId" = ${ctx.company.id}
            FOR UPDATE
          `;
          if (!rad) throw new Stopp(HITTADES_INTE);
          if (rad.avslutad) throw new Stopp(AVSLUTAD);
          return fn(tx, rad);
        },
        { timeout: 15_000 },
      );
      return { stopp: null, data };
    } catch (err) {
      if (err instanceof Stopp) return { stopp: err.message };
      throw err;
    }
  });
  if (!sparat.ok) return sparat;
  if (sparat.data.stopp !== null)
    return { ok: false, error: sparat.data.stopp };

  if (ritaOm) revalidatePath("/mina-sidor/lager/inventering", "layout");
  return { ok: true, data: sparat.data.data };
}

/**
 * Skapar en inventering, eller ger tillbaka den som redan pågår. Företaget
 * låses först, så att två snabba klick inte ger två.
 */
async function skapaEnda(
  companyId: string,
  skapa: (tx: Prisma.TransactionClient) => Promise<{ id: string }>,
): Promise<{ ok: true; id: string } | Fel> {
  const utfall = await medFelhantering(
    "Kunde inte starta inventeringen. Försök igen.",
    async () => {
      try {
        return await prisma.$transaction(
          async (tx) => {
            await tx.$queryRaw`
              SELECT id FROM company WHERE id = ${companyId} FOR UPDATE
            `;
            return await skapa(tx);
          },
          { timeout: 15_000 },
        );
      } catch (err) {
        if (err instanceof Stopp) return { stopp: err.message };
        throw err;
      }
    },
  );
  if (!utfall.ok) return utfall;
  if ("stopp" in utfall.data) return { ok: false, error: utfall.data.stopp };

  revalidatePath("/mina-sidor/lager/inventering", "layout");
  return { ok: true, id: utfall.data.id };
}

export async function startaInventering(datum: string) {
  const ctx = await requireCompany();
  if ("error" in ctx) return ctx;
  const companyId = ctx.company.id;

  const parsed = balansdagSchema.safeParse(datum);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  return skapaEnda(companyId, async (tx) => {
    const pagar = await tx.inventering.findFirst({
      where: { companyId, avslutad: null },
      select: { id: true },
    });
    if (pagar) return pagar;
    return tx.inventering.create({
      data: { companyId, datum: new Date(parsed.data) },
      select: { id: true },
    });
  });
}

/**
 * Rättar en avslutad inventering: en ny med samma balansdag, antal och priser.
 * Den gamla ändras inte. Priserna följer med från den gamla – rättas
 * decemberinventeringen i mars ska den inte få marspriser.
 */
export async function rattaInventering(id: string) {
  const ctx = await requireExistingCompany();
  if ("error" in ctx) return ctx;
  const companyId = ctx.company.id;

  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { ok: false as const, error: HITTADES_INTE };

  return skapaEnda(companyId, async (tx) => {
    const gammal = await tx.inventering.findFirst({
      where: { id: parsed.data, companyId },
      include: { rader: true, rattadAv: { select: { id: true } } },
    });
    if (!gammal) throw new Stopp(HITTADES_INTE);
    if (!gammal.avslutad)
      throw new Stopp("Inventeringen pågår och kan ändras direkt");
    if (gammal.rattadAv) return gammal.rattadAv;

    const pagar = await tx.inventering.findFirst({
      where: { companyId, avslutad: null },
      select: { id: true },
    });
    if (pagar)
      throw new Stopp(
        "Avsluta inventeringen som pågår innan du rättar en annan",
      );

    const ny = await tx.inventering.create({
      data: { companyId, datum: gammal.datum, rattarId: gammal.id },
      select: { id: true },
    });
    await tx.inventeringRad.createMany({
      data: gammal.rader.map((r) => ({
        inventeringId: ny.id,
        artikelId: r.artikelId,
        antal: r.antal,
        benamning: r.benamning,
        artikelnr: r.artikelnr,
        enhet: r.enhet,
        inkopsprisOre: r.inkopsprisOre,
      })),
    });
    return ny;
  });
}

export async function andraBalansdag(inventeringId: string, datum: string) {
  const parsed = balansdagSchema.safeParse(datum);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  return iPagaende(
    inventeringId,
    "Kunde inte ändra datumet. Försök igen.",
    async (tx, inv) => {
      await tx.inventering.update({
        where: { id: inv.id },
        data: { datum: new Date(parsed.data) },
      });
    },
  );
}

/** Artikelns uppgifter, kopierade till raden. */
const ARTIKEL_TILL_RAD = {
  benamning: true,
  artikelnr: true,
  enhet: true,
  inkopsprisOre: true,
} as const;

/**
 * Uppgifterna en ny rad ska få. I en rättning de som stod i den gamla
 * inventeringen: töms ett fält och fylls i igen ska priset från balansdagen
 * vara kvar, inte bytas mot dagens.
 */
async function uppgifterTillRad(
  tx: Prisma.TransactionClient,
  inv: Last,
  artikelId: string,
) {
  const a = await tx.lagerArtikel.findFirst({
    where: { id: artikelId, companyId: inv.companyId },
    select: ARTIKEL_TILL_RAD,
  });
  if (!a) throw new Stopp(ARTIKEL_SAKNAS);
  if (!inv.rattarId) return a;
  const gammal = await tx.inventeringRad.findFirst({
    where: { artikelId, inventeringId: inv.rattarId },
    select: ARTIKEL_TILL_RAD,
  });
  return gammal ?? a;
}

/** Sparar vad som räknats. null = ta bort räkningen, inte 0. */
export async function sparaAntal(
  inventeringId: string,
  artikelId: string,
  antal: number | null,
) {
  const artikel = idSchema.safeParse(artikelId);
  if (!artikel.success) return { ok: false as const, error: ARTIKEL_SAKNAS };
  const parsed = antalSchema.nullable().safeParse(antal);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };
  const varde = parsed.data;

  return iPagaende(
    inventeringId,
    "Kunde inte spara antalet. Försök igen.",
    async (tx, inv) => {
      if (varde === null) {
        await tx.inventeringRad.deleteMany({
          where: { inventeringId: inv.id, artikelId: artikel.data },
        });
        return;
      }
      const uppgifter = await uppgifterTillRad(tx, inv, artikel.data);
      await tx.inventeringRad.upsert({
        where: {
          inventeringId_artikelId: {
            inventeringId: inv.id,
            artikelId: artikel.data,
          },
        },
        create: {
          ...uppgifter,
          inventeringId: inv.id,
          artikelId: artikel.data,
          antal: varde,
        },
        // Bara antalet: i en rättning ska radens pris vara kvar
        update: { antal: varde },
      });
    },
  );
}

/** Lägger in en artikel som inte finns i lagret än, och räknar den direkt. */
export async function raknaNyArtikel(
  inventeringId: string,
  input: LagerArtikelInput,
  antal: number,
) {
  const artikel = lagerArtikelSchema.safeParse(input);
  if (!artikel.success)
    return { ok: false as const, error: forstaFel(artikel.error) };
  const parsed = antalSchema.safeParse(antal);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  const sparat = await iPagaende(
    inventeringId,
    "Kunde inte spara artikeln. Försök igen.",
    async (tx, inv) => {
      const falt = lagerArtikelTillDb(artikel.data);
      const ny = await tx.lagerArtikel.create({
        data: { ...falt, companyId: inv.companyId },
        select: { id: true },
      });
      await tx.inventeringRad.create({
        data: {
          ...falt,
          inventeringId: inv.id,
          artikelId: ny.id,
          antal: parsed.data,
        },
      });
    },
  );
  if (sparat.ok) revalidatePath("/mina-sidor/lager");
  return sparat;
}

/** Sätter de artiklar som inte är räknade till 0. */
export async function sattRestenTillNoll(inventeringId: string) {
  return iPagaende(
    inventeringId,
    "Kunde inte sätta antalen till 0. Försök igen.",
    async (tx, inv) => {
      const kvar = await tx.lagerArtikel.findMany({
        where: oraknade(inv),
        select: {
          id: true,
          ...ARTIKEL_TILL_RAD,
          // Raden i den gamla inventeringen, se uppgifterTillRad. Utan
          // rättning ger det ingen: de oräknade har ingen rad i den här.
          rader: {
            where: { inventeringId: inv.rattarId ?? inv.id },
            select: ARTIKEL_TILL_RAD,
          },
        },
      });
      await tx.inventeringRad.createMany({
        data: kvar.map(({ id, rader, ...a }) => ({
          ...(rader.at(0) ?? a),
          inventeringId: inv.id,
          artikelId: id,
          antal: 0,
        })),
      });
    },
  );
}

/**
 * Byter radens pris mot det som står i lagret nu. Bara i en rättning – annars
 * hämtas priserna ändå när inventeringen avslutas.
 */
export async function anvandLagretsPris(
  inventeringId: string,
  artikelId: string,
) {
  const artikel = idSchema.safeParse(artikelId);
  if (!artikel.success) return { ok: false as const, error: ARTIKEL_SAKNAS };

  return iPagaende(
    inventeringId,
    "Kunde inte ändra priset. Försök igen.",
    async (tx, inv) => {
      if (!inv.rattarId) throw new Stopp("Priset ändras i lagret");
      const a = await tx.lagerArtikel.findFirst({
        where: { id: artikel.data, companyId: inv.companyId },
        select: { inkopsprisOre: true },
      });
      if (!a) throw new Stopp(ARTIKEL_SAKNAS);
      await tx.inventeringRad.updateMany({
        where: { inventeringId: inv.id, artikelId: artikel.data },
        data: { inkopsprisOre: a.inkopsprisOre },
      });
    },
  );
}

/** Låser inventeringen för gott. Alla artiklar måste vara räknade. */
export async function avslutaInventering(inventeringId: string) {
  return iPagaende(
    inventeringId,
    "Kunde inte avsluta inventeringen. Försök igen.",
    async (tx, inv) => {
      const kvar = await tx.lagerArtikel.count({ where: oraknade(inv) });
      if (kvar > 0)
        throw new Stopp(
          kvar === 1
            ? "1 artikel är inte räknad än"
            : `${kvar} artiklar är inte räknade än`,
        );
      const rader = await tx.inventeringRad.count({
        where: { inventeringId: inv.id },
      });
      if (rader === 0) throw new Stopp("Inget är räknat än");

      // Ett pris eller namn kan ha rättats i lagret under räkningen. I en
      // rättning är det de gamla uppgifterna som gäller.
      if (!inv.rattarId) {
        await tx.$executeRaw`
          UPDATE inventering_rad r
          SET benamning = a.benamning,
              artikelnr = a.artikelnr,
              enhet = a.enhet,
              "inkopsprisOre" = a."inkopsprisOre"
          FROM lager_artikel a
          WHERE a.id = r."artikelId" AND r."inventeringId" = ${inv.id}
        `;
      }
      await tx.inventering.update({
        where: { id: inv.id },
        data: { avslutad: new Date() },
      });
    },
  );
}

/**
 * Tar bort en inventering som pågår. En avslutad går aldrig att ta bort.
 * Ritar inte om: sidan som visas tillhör den som just försvann.
 */
export async function avbrytInventering(inventeringId: string) {
  return iPagaende(
    inventeringId,
    "Kunde inte ta bort inventeringen. Försök igen.",
    async (tx, inv) => {
      await tx.inventering.delete({ where: { id: inv.id } });
    },
    { ritaOm: false },
  );
}
