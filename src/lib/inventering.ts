import { z } from "zod";
import { avrundaTillOre, kronorTillOre, radBelopp } from "./job-schema";

// ============================================================
// INVENTERING
// ============================================================
//
// Förrådet räknas en gång om året, till bokslutet. Delas av klient och server.
//
// - Finns en rad är artikeln räknad, även om antalet är 0. Saknas raden är
//   den inte räknad än.
// - Lagervärdet räknas på inköpspriset, aldrig på dagens pris.
// - En avslutad inventering ändras aldrig. Är den fel görs en ny som rättar
//   den, med de gamla antalen och priserna ifyllda.

/**
 * Schablonregeln: hela lagret får tas upp till 97 % av anskaffningsvärdet.
 * Revisorn avgör om den används, så båda värdena visas.
 */
export const SCHABLON_PROCENT = 97;

const MAX_ANTAL = 100_000;

export const antalSchema = z
  .number({ error: "Ange ett antal" })
  .min(0, "Antalet får inte vara negativt")
  .max(MAX_ANTAL, "Antalet är för högt")
  // Listan visar två decimaler. Fler skulle ge ett värde som inte stämmer
  // när revisorn räknar antal × pris för hand.
  .refine((n) => avrundaTillOre(n) === n, "Högst två decimaler");

export const balansdagSchema = z.iso.date("Ange ett giltigt datum");

/** En rad i en avslutad inventering. */
export type InventeringRad = {
  id: string;
  benamning: string;
  artikelnr: string;
  enhet: string;
  antal: number;
  inkopsprisOre: number;
};

/** En artikel att räkna i en pågående inventering. */
export type RakneRad = {
  artikelId: string;
  benamning: string;
  artikelnr: string;
  enhet: string;
  /** null = inte räknad än. 0 = räknad, men slut. */
  antal: number | null;
  /** Priset som används när inventeringen avslutas */
  inkopsprisOre: number;
  /** Pris och enhet i lagret nu. Skiljer sig bara i en rättning. */
  lagretsPrisOre: number;
  lagretsEnhet: string;
};

export type PagaendeInventering = {
  id: string;
  datum: string;
  /** Balansdagen för inventeringen som rättas, eller null */
  rattarDatum: string | null;
  artiklar: RakneRad[];
};

export type AvslutadInventering = {
  id: string;
  datum: string;
  avslutad: string;
  /** Den här inventeringen är en rättning */
  arRattning: boolean;
  /** Rättningen som gäller i stället, eller som pågår */
  rattning: { id: string; avslutad: boolean } | null;
  rader: InventeringRad[];
};

/**
 * Rättningen av en inventering: den som gäller i stället, eller den som pågår.
 * En rättning kan i sin tur vara rättad, så kedjan följs till den sista som är
 * avslutad.
 */
export function rattningAv(
  id: string,
  alla: { id: string; rattarId: string | null; avslutad: Date | null }[],
): AvslutadInventering["rattning"] {
  const nasta = alla.find((i) => i.rattarId === id);
  if (!nasta) return null;
  if (!nasta.avslutad) return { id: nasta.id, avslutad: false };
  const senare = rattningAv(nasta.id, alla);
  return senare?.avslutad ? senare : { id: nasta.id, avslutad: true };
}

/** Det som visas innan man avslutar. Ska stämma med det som låses. */
export type VisatVarde = { antalRader: number; anskaffningOre: number };

/**
 * Har antalet ändrats på en annan enhet? `kanda` är de värden som enheten som
 * sparar vet kan stå i databasen: det den visade, och det den själv har
 * skickat. Står där något annat har någon räknat om artikeln under tiden.
 */
export function antalKrockar(
  nuvarande: number | null,
  nytt: number | null,
  kanda: (number | null)[],
): boolean {
  return nuvarande !== nytt && !kanda.includes(nuvarande);
}

/** Antal × inköpspris i ören, avrundat till hela ören. */
export function radvardeOre(inkopsprisOre: number, antal: number): number {
  return kronorTillOre(radBelopp(inkopsprisOre / 100, antal));
}

/** Lagervärdet: summan av raderna, och samma summa enligt schablonregeln. */
export function lagervarde(rader: { inkopsprisOre: number; antal: number }[]): {
  anskaffningOre: number;
  schablonOre: number;
} {
  const anskaffningOre = rader.reduce(
    (summa, r) => summa + radvardeOre(r.inkopsprisOre, r.antal),
    0,
  );
  return {
    anskaffningOre,
    // På totalen, inte rad för rad – regeln gäller hela lagret
    schablonOre: Math.round((anskaffningOre * SCHABLON_PROCENT) / 100),
  };
}

/** Räknade artiklar som drar ner lagervärdet för att inköpspriset saknas. */
export function saknarPris<
  T extends { antal: number | null; inkopsprisOre: number },
>(rader: T[]): T[] {
  return rader.filter(
    (r) => r.antal != null && r.antal > 0 && !r.inkopsprisOre,
  );
}

/**
 * Balansdagen att föreslå: 31 december. Under första halvåret görs (eller
 * rättas) bokslutet för året som gått.
 */
export function foreslagenBalansdag(idag: string): string {
  const [ar, manad] = idag.split("-").map(Number);
  return `${manad <= 6 ? ar - 1 : ar}-12-31`;
}

/** 12.5 → "12,5". Utan tusentalsmellanslag, så att det går att redigera. */
export function antalTillText(antal: number): string {
  return String(antal).replace(".", ",");
}
