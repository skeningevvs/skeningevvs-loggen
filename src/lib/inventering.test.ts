import { describe, expect, it } from "vitest";
import {
  antalKrockar,
  antalSchema,
  antalTillText,
  balansdagSchema,
  foreslagenBalansdag,
  lagervarde,
  radvardeOre,
  rattningAv,
  saknarPris,
} from "./inventering";

// Alla förväntade belopp är skrivna för hand, inte framräknade med koden.

const rad = (antal: number, inkopsprisOre: number) => ({
  antal,
  inkopsprisOre,
});

describe("radvärde = antal × inköpspris", () => {
  it("48 m × 94,50 kr = 4 536,00 kr", () => {
    expect(radvardeOre(9450, 48)).toBe(453600);
  });

  it("12,5 m × 141,00 kr = 1 762,50 kr", () => {
    expect(radvardeOre(14100, 12.5)).toBe(176250);
  });

  it("halva ören avrundas uppåt: 7,3 m × 0,95 kr = 6,935 → 6,94 kr", () => {
    expect(radvardeOre(95, 7.3)).toBe(694);
  });

  it("0 räknade och saknat pris ger 0 kr", () => {
    expect(radvardeOre(9450, 0)).toBe(0);
    expect(radvardeOre(0, 10)).toBe(0);
  });
});

describe("lagervärde", () => {
  it("4 536,00 + 1 762,50 + 0 = 6 298,50 kr, och 97 % = 6 109,55 kr", () => {
    const rader = [rad(48, 9450), rad(12.5, 14100), rad(10, 0)];
    expect(lagervarde(rader)).toEqual({
      anskaffningOre: 629850,
      // 6 109,545 avrundat uppåt
      schablonOre: 610955,
    });
  });

  it("97 % räknas på summan, inte rad för rad", () => {
    // 3 × 0,10 = 0,30 kr → 0,291 → 0,29 kr.
    // Rad för rad: 0,097 → 0,10 kr styck, alltså 0,30 kr.
    expect(lagervarde([rad(1, 10), rad(1, 10), rad(1, 10)])).toEqual({
      anskaffningOre: 30,
      schablonOre: 29,
    });
  });

  it("summan är exakt raderna som visas, även när varje rad avrundas", () => {
    // 6,935 → 6,94 per rad, två rader = 13,88 (inte 13,87)
    expect(lagervarde([rad(7.3, 95), rad(7.3, 95)]).anskaffningOre).toBe(1388);
  });

  it("ett tomt lager är värt 0 kr", () => {
    expect(lagervarde([])).toEqual({ anskaffningOre: 0, schablonOre: 0 });
  });
});

it("varnar bara för räknade artiklar som finns men saknar pris", () => {
  const rader = [
    { namn: "finns, pris saknas", antal: 10, inkopsprisOre: 0 },
    { namn: "slut, pris saknas", antal: 0, inkopsprisOre: 0 },
    { namn: "inte räknad", antal: null, inkopsprisOre: 0 },
    { namn: "har pris", antal: 3, inkopsprisOre: 9450 },
  ];
  expect(saknarPris(rader).map((r) => r.namn)).toEqual(["finns, pris saknas"]);
});

describe("vilken rättning som gäller", () => {
  const klar = new Date("2027-01-15");
  const A = { id: "A", rattarId: null, avslutad: klar };
  const B = { id: "B", rattarId: "A", avslutad: klar };
  const C = { id: "C", rattarId: "B", avslutad: klar };

  it("utan rättning gäller inventeringen själv", () => {
    expect(rattningAv("A", [A])).toBeNull();
  });

  it("en rättning som pågår ersätter inte än", () => {
    const pagar = { ...B, avslutad: null };
    expect(rattningAv("A", [A, pagar])).toEqual({ id: "B", avslutad: false });
  });

  it("en rättad rättning: den sista gäller för alla före den", () => {
    const alla = [A, B, C];
    expect(rattningAv("A", alla)).toEqual({ id: "C", avslutad: true });
    expect(rattningAv("B", alla)).toEqual({ id: "C", avslutad: true });
    expect(rattningAv("C", alla)).toBeNull();
  });

  it("pågår rättningen av en rättning gäller den som är avslutad", () => {
    const alla = [A, B, { ...C, avslutad: null }];
    expect(rattningAv("A", alla)).toEqual({ id: "B", avslutad: true });
    expect(rattningAv("B", alla)).toEqual({ id: "C", avslutad: false });
  });
});

describe("samma artikel räknad på två enheter", () => {
  it("telefonens gamla 5 får inte skriva över datorns nyare 7", () => {
    // Telefonen visade "inte räknad" när 5 skrevs in
    expect(antalKrockar(7, 5, [null])).toBe(true);
  });

  it("står det gamla värdet kvar går det bra att spara", () => {
    expect(antalKrockar(null, 5, [null])).toBe(false);
    expect(antalKrockar(5, 7, [5])).toBe(false);
  });

  it("kom svaret aldrig fram är det egna antalet ingen krock", () => {
    // 5 skickades och sparades utan svar, sedan ändrades det till 8
    expect(antalKrockar(5, 5, [null])).toBe(false);
    expect(antalKrockar(5, 8, [null, 5])).toBe(false);
  });

  it("0 är ett räknat antal, inte samma sak som oräknat", () => {
    expect(antalKrockar(0, 5, [null])).toBe(true);
    expect(antalKrockar(null, 5, [0])).toBe(true);
  });
});

describe("antal", () => {
  const fel = (v: unknown) => {
    const r = antalSchema.safeParse(v);
    return r.success ? null : r.error.issues[0].message;
  };

  it("0 och två decimaler går bra", () => {
    expect(fel(0)).toBeNull();
    expect(fel(12.5)).toBeNull();
    expect(fel(1.15)).toBeNull();
    expect(fel(100_000)).toBeNull();
  });

  it("text, negativt, för högt och tre decimaler stoppas på svenska", () => {
    expect(fel(NaN)).toBe("Ange ett antal");
    expect(fel(null)).toBe("Ange ett antal");
    expect(fel(-1)).toBe("Antalet får inte vara negativt");
    expect(fel(100_001)).toBe("Antalet är för högt");
    expect(fel(1.234)).toBe("Högst två decimaler");
  });

  it("visas med komma och utan tusentalsmellanslag", () => {
    expect(antalTillText(12.5)).toBe("12,5");
    expect(antalTillText(1250)).toBe("1250");
    expect(antalTillText(0)).toBe("0");
  });
});

describe("balansdag", () => {
  it("under hösten föreslås årets sista dag", () => {
    expect(foreslagenBalansdag("2026-12-12")).toBe("2026-12-31");
    expect(foreslagenBalansdag("2026-07-01")).toBe("2026-12-31");
  });

  it("under våren föreslås förra årets sista dag", () => {
    expect(foreslagenBalansdag("2027-01-02")).toBe("2026-12-31");
    expect(foreslagenBalansdag("2027-06-30")).toBe("2026-12-31");
  });

  it("ett datum som inte finns stoppas", () => {
    expect(balansdagSchema.safeParse("2026-12-31").success).toBe(true);
    expect(balansdagSchema.safeParse("2026-02-29").success).toBe(false);
    expect(balansdagSchema.safeParse("").success).toBe(false);
  });
});
