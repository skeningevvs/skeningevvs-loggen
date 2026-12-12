/** Dagens datum som `YYYY-MM-DD` i lokal tid (inte UTC som `toISOString()`). */
export function idag(): string {
  const nu = new Date();
  const ar = nu.getFullYear();
  const manad = String(nu.getMonth() + 1).padStart(2, "0");
  const dag = String(nu.getDate()).padStart(2, "0");
  return `${ar}-${manad}-${dag}`;
}

/**
 * Dagens datum i Sverige som `YYYY-MM-DD`. För servern, som går i UTC:
 * `idag()` skulle där ge gårdagens datum mellan midnatt och kl. 01/02.
 */
export function idagISverige(): string {
  return datumISverige(new Date());
}

/** En tidpunkt → datumet i Sverige som `YYYY-MM-DD`. */
export function datumISverige(tidpunkt: Date): string {
  const delar = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Stockholm",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(tidpunkt);
  const del = (typ: string) => delar.find((d) => d.type === typ)?.value;
  return `${del("year")}-${del("month")}-${del("day")}`;
}

/** `YYYY-MM-DD` + n dagar → `YYYY-MM-DD`. Räknar i UTC, så sommartid spelar ingen roll. */
export function laggTillDagar(datum: string, dagar: number): string {
  const [ar, manad, dag] = datum.split("-").map(Number);
  return new Date(Date.UTC(ar, manad - 1, dag + dagar))
    .toISOString()
    .slice(0, 10);
}

/** Månadernas namn, januari först. Index 0 = månad 1. */
export const MANADSNAMN = [
  "januari",
  "februari",
  "mars",
  "april",
  "maj",
  "juni",
  "juli",
  "augusti",
  "september",
  "oktober",
  "november",
  "december",
] as const;

/** Månad 1–12 → "jan", "feb" … */
export function kortManad(manad: number): string {
  return MANADSNAMN[manad - 1].slice(0, 3);
}

/** `YYYY-MM-DD` → t.ex. "25 nov". Tolkas som ett datum, utan tidszon. */
export function kortDatum(datum: string): string {
  const [ar, manad, dag] = datum.split("-").map(Number);
  return new Date(ar, manad - 1, dag).toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "short",
  });
}

const SVENSK_TID = "Europe/Stockholm";

function aretISverige(d: Date): string {
  return d.toLocaleDateString("sv-SE", {
    timeZone: SVENSK_TID,
    year: "numeric",
  });
}

/**
 * En tidpunkt (ISO, t.ex. `skapad`) → "12 nov." i svensk tid. Årtalet
 * skrivs bara ut om det inte är i år.
 */
export function kortTidpunkt(iso: string): string {
  const d = new Date(iso);
  const iAr = aretISverige(d) === aretISverige(new Date());
  return d.toLocaleDateString("sv-SE", {
    timeZone: SVENSK_TID,
    day: "numeric",
    month: "short",
    ...(iAr ? {} : { year: "numeric" }),
  });
}

/** `YYYY-MM-DD` → "25 nov.", med årtal om det inte är i år. Utan tidszon. */
export function kortDatumMedAr(datum: string): string {
  const ar = datum.slice(0, 4);
  return ar === aretISverige(new Date())
    ? kortDatum(datum)
    : `${kortDatum(datum)} ${ar}`;
}
