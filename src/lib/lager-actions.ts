"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  lagerArtikelSchema,
  lagerArtikelTillDb,
  type LagerArtikelInput,
} from "./lager";
import { prisma } from "./prisma";
import {
  arUnikhetsfel,
  forstaFel,
  idSchema,
  medFelhantering,
  requireCompany,
  requireExistingCompany,
  type Fel,
} from "./server-hjalp";

// Skrivningar för lagret. Varje export blir en anropbar endpoint –
// läsningarna ligger i queries.ts.

const SPARFEL = "Kunde inte spara artikeln. Försök igen.";
const DUBBLETT =
  "Artikelnumret finns redan i lagret. Ligger artikeln bland de inaktiva kan du aktivera den igen.";

/** Som medFelhantering, men med ett eget meddelande om numret redan finns. */
async function sparaArtikel<T>(
  fn: () => Promise<T>,
): Promise<{ ok: true; data: T } | Fel> {
  const sparat = await medFelhantering(SPARFEL, async () => {
    try {
      return { dubblett: false as const, varde: await fn() };
    } catch (err) {
      if (arUnikhetsfel(err)) return { dubblett: true as const };
      throw err;
    }
  });
  if (!sparat.ok) return sparat;
  if (sparat.data.dubblett) return { ok: false, error: DUBBLETT };
  return { ok: true, data: sparat.data.varde };
}

export async function createLagerArtikel(input: LagerArtikelInput) {
  const ctx = await requireCompany();
  if ("error" in ctx) return ctx;
  const { company } = ctx;

  const parsed = lagerArtikelSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false as const, error: forstaFel(parsed.error) };

  const sparat = await sparaArtikel(() =>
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
  const sparat = await sparaArtikel(() =>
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
 * Tar bort en artikel. Inget revalidatePath: det skulle rita om sidan som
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
      prisma.lagerArtikel.deleteMany({
        where: { id: artikelId.data, companyId: company.id },
      }),
  );
  if (!borttagen.ok) return borttagen;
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
