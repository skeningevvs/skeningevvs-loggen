import "server-only";

import type { Prisma } from "@prisma/client";
import { arUnikhetsfel, medFelhantering, type Fel } from "./server-hjalp";

// Det som lagret och inventeringen har gemensamt i databasen. Delas av
// lager-actions.ts, inventering-actions.ts och queries.ts. Filen har inte
// "use server" – inget här blir en endpoint.

const DUBBLETT =
  "Artikelnumret finns redan i lagret. Ligger artikeln bland de inaktiva kan du aktivera den igen.";

/** Som medFelhantering, men med ett eget meddelande om numret redan finns. */
export async function sparaArtikel<T>(
  meddelande: string,
  fn: () => Promise<T>,
): Promise<{ ok: true; data: T } | Fel> {
  const sparat = await medFelhantering(meddelande, async () => {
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

/**
 * Artiklarna som ska räknas i en inventering: de aktiva. I en rättning också
 * de som fanns i den gamla, även om de har inaktiverats sedan dess – annars
 * försvinner de ur lagervärdet när antalet töms.
 */
export function skaRaknas(inventering: {
  companyId: string;
  rattarId: string | null;
}): Prisma.LagerArtikelWhereInput {
  const { companyId, rattarId } = inventering;
  return {
    companyId,
    OR: [
      { aktiv: true },
      ...(rattarId ? [{ rader: { some: { inventeringId: rattarId } } }] : []),
    ],
  };
}

/** De av dem som inte är räknade än, alltså saknar rad. */
export function oraknade(inventering: {
  id: string;
  companyId: string;
  rattarId: string | null;
}): Prisma.LagerArtikelWhereInput {
  return {
    ...skaRaknas(inventering),
    rader: { none: { inventeringId: inventering.id } },
  };
}
