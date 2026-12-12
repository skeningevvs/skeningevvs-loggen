import { NextRequest } from "next/server";
import {
  antalTillText,
  lagervarde,
  radvardeOre,
  SCHABLON_PROCENT,
} from "@/lib/inventering";
import { enhetText } from "@/lib/lager";
import { getAvslutadInventering } from "@/lib/queries";
import { inloggatForetag } from "@/lib/server-hjalp";
import { csvFil, oreTillText } from "../csv";

// En avslutad inventering som CSV (?id=…). En läsning: kräver inloggning,
// filtrerar på företaget och ändrar ingenting.

export async function GET(request: NextRequest) {
  const company = await inloggatForetag();
  if (!company) return new Response("Inte inloggad", { status: 401 });

  const id = request.nextUrl.searchParams.get("id");
  const inventering = id ? await getAvslutadInventering(id) : null;
  if (!inventering) {
    return new Response("Inventeringen hittades inte", { status: 404 });
  }

  const varde = lagervarde(inventering.rader);
  // En ersatt inventering får inte gå att förväxla med den som gäller
  const ersatt = inventering.rattning?.avslutad === true;
  const [tillagg, status] = ersatt
    ? ["-ersatt", "Ersatt av en rättning, ska inte användas"]
    : inventering.arRattning
      ? ["-rattning", "Rättning, gäller"]
      : ["", "Gäller"];
  return csvFil(
    `inventering-${inventering.datum}${tillagg}.csv`,
    ["Artikelnummer", "Benämning", "Antal", "Enhet", "Inköpspris", "Värde"],
    [
      ...inventering.rader.map((r) => [
        r.artikelnr,
        r.benamning,
        antalTillText(r.antal),
        enhetText(r.enhet),
        oreTillText(r.inkopsprisOre),
        oreTillText(radvardeOre(r.inkopsprisOre, r.antal)),
      ]),
      ["", "Summa", "", "", "", oreTillText(varde.anskaffningOre)],
      [
        "",
        `${SCHABLON_PROCENT} % enligt schablonregeln`,
        "",
        "",
        "",
        oreTillText(varde.schablonOre),
      ],
      ["", "Balansdag", "", "", "", inventering.datum],
      ["", "Status", "", "", "", status],
    ],
  );
}
