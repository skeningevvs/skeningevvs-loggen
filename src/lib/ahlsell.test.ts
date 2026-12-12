import { describe, expect, it } from "vitest";
import { hopskrivetArtikelnr } from "./ahlsell";

describe("hopskrivetArtikelnr", () => {
  it("ett nummer med mellanslag skrivs ihop", () => {
    expect(hopskrivetArtikelnr(["175", "21", "05"])).toBe("1752105");
    expect(hopskrivetArtikelnr(["776", "33", "29V"])).toBe("7763329V");
  });

  it("början av ett nummer räcker", () => {
    expect(hopskrivetArtikelnr(["175", "21"])).toBe("17521");
  });

  it("mått och vanliga ord är inga artikelnummer", () => {
    expect(hopskrivetArtikelnr(["15", "22"])).toBeNull();
    expect(hopskrivetArtikelnr(["kopparrör", "15"])).toBeNull();
    expect(hopskrivetArtikelnr(["1752105", "rakt"])).toBeNull();
  });

  it("ett enda ord söks redan som det är", () => {
    expect(hopskrivetArtikelnr(["1752105"])).toBeNull();
  });
});
