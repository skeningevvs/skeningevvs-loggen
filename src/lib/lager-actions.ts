"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  lagerArtikelSchema,
  lagerArtikelTillDb,
  type LagerArtikelInput,
} from "./lager";
import { sparaArtikel } from "./lager-db";
import { prisma } from "./prisma";
import {
  forstaFel,
  idSchema,
  medFelhantering,
  requireCompany,
  requireExistingCompany,
} from "./server-hjalp";

// Skrivningar för lagret. Varje export blir en anropbar endpoint –
// läsningarna ligger i queries.ts.

const SPARFEL = "Kunde inte spara artikeln. Försök igen.";

export async function createLagerArtikel(input: LagerArtikelInput) {
  const ctx = await requireCompany();
  if ("error" in ctx) return ctx;
  const { company } = ctx;

  const parsed = lagerArtikelSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  const sparat = await sparaArtikel(SPARFEL, () =>
    prisma.lagerArtikel.create({
      data: { ...lagerArtikelTillDb(parsed.data), companyId: company.id },
      select: { id: true },
    }),
  );
  if (!sparat.ok) return sparat;

  revalidatePath("/mina-sidor/lager");
  return { ok: true as const };
}

export async function updateLagerArtikel(id: string, input: LagerArtikelInput) {
  const ctx = await requireExistingCompany();
  if ("error" in ctx) return ctx;
  const { company } = ctx;

  const artikelId = idSchema.safeParse(id);
  if (!artikelId.success)
    return { ok: false as const, error: "Artikeln hittades inte" };

  const parsed = lagerArtikelSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  // updateMany med companyId: ändrar bara en artikel som tillhör företaget
  const sparat = await sparaArtikel(SPARFEL, () =>
    prisma.lagerArtikel.updateMany({
      where: { id: artikelId.data, companyId: company.id },
      data: lagerArtikelTillDb(parsed.data),
    }),
  );
  if (!sparat.ok) return sparat;
  if (sparat.data.count === 0)
    return { ok: false as const, error: "Artikeln hittades inte" };

  revalidatePath("/mina-sidor/lager");
  revalidatePath(`/mina-sidor/lager/${artikelId.data}/redigera`);
  return { ok: true as const };
}

/**
 * Tar bort en artikel. Ingår den i en avslutad inventering kan den bara
 * inaktiveras – lagervärdet till bokslutet måste gå att följa. Är den räknad i
 * en inventering som pågår tas räkningen bort med den, annars går en artikel
 * som lagts in fel inte att bli av med.
 *
 * Inget revalidatePath: det skulle rita om sidan som
 * visas, och den tillhör artikeln som just försvann. Klienten byter sida.
 */
export async function deleteLagerArtikel(id: string) {
  const ctx = await requireExistingCompany();
  if ("error" in ctx) return ctx;
  const { company } = ctx;

  const artikelId = idSchema.safeParse(id);
  if (!artikelId.success)
    return { ok: false as const, error: "Artikeln hittades inte" };

  const borttagen = await medFelhantering(
    "Kunde inte ta bort artikeln. Försök igen.",
    () =>
      prisma.$transaction(async (tx) => {
        // Samma lås som i inventering-actions.ts, så att inventeringen inte
        // hinner avslutas mellan kontrollen och borttagningen
        await tx.$queryRaw`
          SELECT id FROM inventering
          WHERE "companyId" = ${company.id} AND avslutad IS NULL
          FOR UPDATE
        `;
        const artikel = { id: artikelId.data, companyId: company.id };
        const inventerad = await tx.inventeringRad.count({
          where: { artikel, inventering: { avslutad: { not: null } } },
        });
        if (inventerad > 0) return { inventerad: true, count: 0 };
        await tx.inventeringRad.deleteMany({ where: { artikel } });
        const { count } = await tx.lagerArtikel.deleteMany({ where: artikel });
        return { inventerad: false, count };
      }),
  );
  if (!borttagen.ok) return borttagen;
  if (borttagen.data.inventerad)
    return {
      ok: false as const,
      error: "Artikeln ingår i en inventering och kan bara inaktiveras.",
    };
  if (borttagen.data.count === 0)
    return { ok: false as const, error: "Artikeln hittades inte" };

  return { ok: true as const };
}

/** Inaktiverar en artikel som inte längre lagerhålls, eller aktiverar den igen. */
export async function setLagerArtikelAktiv(id: string, aktiv: boolean) {
  const ctx = await requireExistingCompany();
  if ("error" in ctx) return ctx;
  const { company } = ctx;

  const artikelId = idSchema.safeParse(id);
  const varde = z.boolean().safeParse(aktiv);
  if (!artikelId.success || !varde.success)
    return { ok: false as const, error: "Artikeln hittades inte" };

  const sparat = await medFelhantering(SPARFEL, () =>
    prisma.lagerArtikel.updateMany({
      where: { id: artikelId.data, companyId: company.id },
      data: { aktiv: varde.data },
    }),
  );
  if (!sparat.ok) return sparat;
  if (sparat.data.count === 0)
    return { ok: false as const, error: "Artikeln hittades inte" };

  revalidatePath("/mina-sidor/lager");
  revalidatePath(`/mina-sidor/lager/${artikelId.data}/redigera`);
  return { ok: true as const };
}
