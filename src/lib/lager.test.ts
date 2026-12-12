import { describe, expect, it } from "vitest";
import {
  jamforBenamning,
  lagerArtikelSchema,
  lagerArtikelTillDb,
  matcharLagerSok,
  prisPerEnhet,
} from "./lager";

// Alla förväntade belopp är skrivna för hand, inte framräknade med koden.

/** Validerar och gör om till databasfält, som servern gör. */
function tillDb(data: Record<string, unknown>) {
  return lagerArtikelTillDb(
    lagerArtikelSchema.parse({ benamning: "Kopparrör", ...data }),
  );
}

function fel(data: Record<string, unknown>) {
  const r = lagerArtikelSchema.safeParse({ benamning: "Kopparrör", ...data });
  return r.success ? null : r.error.issues[0].message;
}

describe("inköpspris sparas i ören", () => {
  it("100,97 kr/m → 10097 och 152,33 kr/m → 15233", () => {
    expect(tillDb({ inkopspris: 100.97 }).inkopsprisOre).toBe(10097);
    expect(tillDb({ inkopspris: 152.33 }).inkopsprisOre).toBe(15233);
  });

  it("1,005 kr avrundas uppåt till 101 öre trots flyttalsfel", () => {
    expect(tillDb({ inkopspris: 1.005 }).inkopsprisOre).toBe(101);
  });

  it("saknat pris blir 0, negativt, ogiltigt och orimligt pris stoppas", () => {
    expect(tillDb({}).inkopsprisOre).toBe(0);
    expect(fel({ inkopspris: -1 })).toBe("Inköpspris får inte vara negativt");
    expect(fel({ inkopspris: NaN })).toBe("Ange inköpspris");
    expect(fel({ inkopspris: 1_000_001 })).toBe("Inköpspriset är för högt");
  });
});

describe("artikelnummer", () => {
  it("tomt eller bara mellanslag sparas som null, aldrig som tom sträng", () => {
    expect(tillDb({}).artikelnr).toBeNull();
    expect(tillDb({ artikelnr: "  " }).artikelnr).toBeNull();
  });

  it("mellanslag och små bokstäver skrivs om till prislistans form", () => {
    expect(tillDb({ artikelnr: " 1752105 " }).artikelnr).toBe("1752105");
    expect(tillDb({ artikelnr: "775 21 05" }).artikelnr).toBe("7752105");
    expect(tillDb({ artikelnr: "7763329v" }).artikelnr).toBe("7763329V");
  });
});

it("benämning krävs", () => {
  expect(fel({ benamning: "  " })).toBe("Benämning krävs");
});

it("pris per enhet visas alltid med ören, och tom enhet blir st", () => {
  // toLocaleString använder hårt mellanslag mellan tusental
  const text = (ore: number, enhet: string) =>
    prisPerEnhet(ore, enhet).replace(/\s/g, " ");
  expect(text(10097, "M")).toBe("100,97 kr/m");
  expect(text(11000, "")).toBe("110,00 kr/st");
  expect(text(7349790, "ST")).toBe("73 497,90 kr/st");
});

it("sorterar på svenska: små bokstäver bland stora, å ä ö sist, 22 före 100", () => {
  const namn = [
    "Ängöl",
    "TAPPVATTEN",
    "kopparrör 15 mm",
    "100 rör",
    "Åkrok",
    "BLANDNINGSVENTIL",
    "22 KOPPLING",
  ];
  expect(namn.sort(jamforBenamning)).toEqual([
    "22 KOPPLING",
    "100 rör",
    "BLANDNINGSVENTIL",
    "kopparrör 15 mm",
    "TAPPVATTEN",
    "Åkrok",
    "Ängöl",
  ]);
});

describe("sökning i lagret", () => {
  const ror = {
    benamning: "15x1.0 KOPPARRÖR RAKT L=5MEN1057 R290",
    artikelnr: "1752105",
  };

  it("orden får stå i valfri ordning, som i Ahlsell-sökningen", () => {
    expect(matcharLagerSok(ror, "kopparrör 15")).toBe(true);
    expect(matcharLagerSok(ror, " rakt  17521 ")).toBe(true);
  });

  it("alla ord måste finnas, och tom sökning visar allt", () => {
    expect(matcharLagerSok(ror, "kopparrör 22")).toBe(false);
    expect(matcharLagerSok(ror, "  ")).toBe(true);
  });
});
