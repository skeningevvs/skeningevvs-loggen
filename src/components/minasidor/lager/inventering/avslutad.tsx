import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { fakturaKr } from "@/lib/faktura";
import {
  antalTillText,
  lagervarde,
  radvardeOre,
  saknarPris,
  SCHABLON_PROCENT,
  type AvslutadInventering,
} from "@/lib/inventering";
import { enhetText, prisPerEnhet } from "@/lib/lager";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SumRow } from "@/components/minasidor/formular";
import { InfoRuta, SidHuvud } from "@/components/minasidor/sida";
import RattaKnapp from "./ratta-knapp";

/** En avslutad inventering. Bara läsning – raderna ändras aldrig. */
export default function Avslutad({
  inventering: i,
}: {
  inventering: AvslutadInventering;
}) {
  const varde = lagervarde(i.rader);
  const utanPris = saknarPris(i.rader).length;

  return (
    <>
      <SidHuvud
        titel={`Inventering ${i.datum}`}
        beskrivning={`Avslutad ${i.avslutad}${i.arRattning ? " · rättning" : ""}. Priserna är exkl. moms.`}
        tillbaka={{
          href: "/mina-sidor/lager/inventering",
          text: "Inventering",
        }}
        atgard={
          <>
            <Button variant="outline" asChild>
              <a href={`/api/export/inventering?id=${i.id}`} download>
                <Download className="h-4 w-4" />
                CSV
              </a>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/mina-sidor/lager/inventering/${i.id}/skriv-ut`}>
                <Printer className="h-4 w-4" />
                Skriv ut
              </Link>
            </Button>
            {!i.rattning && <RattaKnapp inventeringId={i.id} />}
          </>
        }
      />

      {i.rattning && (
        <InfoRuta ton="varning">
          {i.rattning.avslutad
            ? "Den här inventeringen är ersatt av en rättning och ska inte användas i bokslutet. "
            : "En rättning av den här inventeringen pågår. "}
          <Link
            href={`/mina-sidor/lager/inventering/${i.rattning.id}`}
            className="font-medium underline"
          >
            {i.rattning.avslutad ? "Öppna den som gäller" : "Öppna rättningen"}
          </Link>
        </InfoRuta>
      )}

      <Card className="mb-6">
        <CardContent className="space-y-2 text-sm">
          <SumRow
            label="Lagervärde"
            value={fakturaKr(varde.anskaffningOre / 100)}
          />
          <SumRow
            label={`${SCHABLON_PROCENT} % (schablonregeln)`}
            value={fakturaKr(varde.schablonOre / 100)}
          />
          <p className="pt-1 text-xs text-muted-foreground">
            Revisorn avgör vilket av värdena som används i bokslutet.
          </p>
          {utanPris > 0 && (
            <p className="text-xs text-varning">
              {utanPris === 1 ? "1 artikel" : `${utanPris} artiklar`} saknar
              inköpspris och räknas som 0 kr.
            </p>
          )}
        </CardContent>
      </Card>

      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {i.rader.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm"
          >
            <span className="min-w-0">
              <span className="block font-medium break-words">
                {r.benamning}
              </span>
              {r.artikelnr && (
                <span className="block text-xs text-muted-foreground">
                  Art.nr {r.artikelnr}
                </span>
              )}
            </span>
            <span className="shrink-0 text-right tabular-nums">
              <span className="block font-medium">
                {fakturaKr(radvardeOre(r.inkopsprisOre, r.antal) / 100)}
              </span>
              <span className="block text-xs text-muted-foreground">
                {antalTillText(r.antal)} {enhetText(r.enhet)}
                {r.inkopsprisOre > 0
                  ? ` × ${prisPerEnhet(r.inkopsprisOre, r.enhet)}`
                  : " · pris saknas"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
