import { z } from "zod";
import { fakturaKr } from "./faktura";
import { kronorTillOre } from "./job-schema";

// ============================================================
// LAGER
// ============================================================
//
// Registret över material i förrådet. Delas av klient och server.
//
// Det finns två priser, och de får inte blandas ihop:
// - inköpspriset är vad som betalades. Det sparas och ändras bara för hand,
//   eftersom lagervärdet till bokslutet räknas på det.
// - dagens pris läses ur Ahlsells prislista när sidan visas. Det sparas inte.

/** Högsta inköpspris. Ören lagras som Int, som rymmer drygt 21 miljoner kr. */
const MAX_PRIS_KR = 1_000_000;

const högstTecken = (n: number) => `Högst ${n} tecken`;

export const lagerArtikelSchema = z.object({
  benamning: z
    .string()
    .trim()
    .min(1, "Benämning krävs")
    .max(120, högstTecken(120)),
  artikelnr: z.string().trim().max(50, högstTecken(50)).default(""),
  enhet: z.string().trim().max(10, högstTecken(10)).default(""),
  /** Kronor per enhet, exkl. moms */
  inkopspris: z
    .number({ error: "Ange inköpspris" })
    .min(0, "Inköpspris får inte vara negativt")
    .max(MAX_PRIS_KR, "Inköpspriset är för högt")
    .default(0),
});

export type LagerArtikelInput = z.output<typeof lagerArtikelSchema>;

/** En lagerartikel så som sidorna läser den. */
export type LagerArtikel = {
  id: string;
  artikelnr: string;
  benamning: string;
  enhet: string;
  inkopsprisOre: number;
  aktiv: boolean;
};

/** Med dagens pris ur Ahlsells prislista, eller null om det inte finns något. */
export type LagerListrad = LagerArtikel & {
  dagensPris: { ore: number; enhet: string } | null;
};

/** Validerad artikel → databasfält. */
export function lagerArtikelTillDb(d: LagerArtikelInput) {
  return {
    benamning: d.benamning,
    // null, aldrig "": det unika indexet tillåter flera artiklar utan nummer
    // Utan mellanslag och med stora bokstäver, som i Ahlsells prislista. Annars
    // hittas inget pris, och "775 21 05" räknas inte som dubblett av "7752105".
    artikelnr: d.artikelnr.replace(/\s/g, "").toUpperCase() || null,
    enhet: d.enhet,
    inkopsprisOre: kronorTillOre(d.inkopspris),
  };
}

// Databasen sorterar efter teckenkod (C.UTF-8): små bokstäver efter Z, Ä före Å
const svenska = new Intl.Collator("sv", { numeric: true });

/** Svensk bokstavsordning för lagerlistan, med tal i storleksordning. */
export function jamforBenamning(a: string, b: string): number {
  return svenska.compare(a, b);
}

/** Varje sökord ska finnas i benämningen eller artikelnumret, i valfri ordning. */
export function matcharLagerSok(
  artikel: Pick<LagerArtikel, "benamning" | "artikelnr">,
  sok: string,
): boolean {
  const text = `${artikel.benamning} ${artikel.artikelnr}`.toLowerCase();
  return sok
    .toLowerCase()
    .split(/\s+/)
    .every((ord) => text.includes(ord));
}

/** "ST" → "st", tomt → "st". */
export function enhetText(enhet: string): string {
  return (enhet || "st").toLowerCase();
}

/** 10097 ören, "M" → "100,97 kr/m". Alltid med ören, så att kolumnen linjerar. */
export function prisPerEnhet(ore: number, enhet: string): string {
  return `${fakturaKr(ore / 100)}/${enhetText(enhet)}`;
}
