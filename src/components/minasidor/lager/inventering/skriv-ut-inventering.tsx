"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { fakturaKr } from "@/lib/faktura";
import {
  antalTillText,
  lagervarde,
  radvardeOre,
  SCHABLON_PROCENT,
  type AvslutadInventering,
} from "@/lib/inventering";
import { enhetText } from "@/lib/lager";
import { Button } from "@/components/ui/button";

/** Inventeringslistan att skriva under. Ritar bara upp det som är sparat. */
export default function SkrivUtInventering({
  inventering: i,
  foretag,
}: {
  inventering: AvslutadInventering;
  foretag: { namn: string; orgNummer: string };
}) {
  const varde = lagervarde(i.rader);

  return (
    <div className="flex-1 bg-white">
      <style>{`
        /* Bara inuti listan, se skriv-ut-offert.tsx */
        .sida, .sida * { box-sizing: border-box; margin: 0; padding: 0; }
        .sida { padding: 2cm; max-width: 21cm; margin: 0 auto; font-family: Arial, sans-serif; font-size: 10pt; color: #1a1a1a; }
        .header { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; border-bottom: 2px solid #1a1a1a; padding-bottom: 14px; margin-bottom: 18px; }
        .header h1 { font-size: 20pt; font-weight: 700; }
        .header p { line-height: 1.5; }
        .namn { font-size: 13pt; font-weight: 700; }
        .sida .ersatt { border: 2px solid #dc2626; color: #dc2626; font-weight: 700; padding: 8px 10px; margin-bottom: 16px; }
        table.rader { width: 100%; border-collapse: collapse; }
        table.rader th { text-align: left; font-size: 8pt; text-transform: uppercase; color: #666; padding: 5px 6px; border-bottom: 1.5px solid #1a1a1a; }
        table.rader td { padding: 5px 6px; border-bottom: 1px solid #ddd; font-size: 9.5pt; vertical-align: top; }
        table.rader tr { break-inside: avoid; }
        table.rader .right { text-align: right; white-space: nowrap; }
        .litet { display: block; font-size: 8pt; color: #666; }
        .sida .avslutning { break-inside: avoid; margin-top: 18px; }
        .sida .summa { margin-left: auto; width: 320px; max-width: 100%; border-collapse: collapse; }
        .summa td { padding: 4px 6px; }
        .summa td:last-child { text-align: right; white-space: nowrap; }
        .summa tr:first-child td { font-weight: 700; font-size: 11pt; border-top: 1.5px solid #1a1a1a; padding-top: 8px; }
        .sida .intyg { margin-top: 32px; }
        .sida .underskrift { display: grid; grid-template-columns: 1fr 2fr; gap: 44px 24px; margin-top: 48px; }
        .underskrift div { border-top: 1px solid #1a1a1a; padding-top: 4px; font-size: 8.5pt; color: #444; }
        .underskrift .bred { grid-column: 2; }
        /* Tabellen är bredare än en smal telefon – rulla den, inte hela sidan */
        @media screen and (max-width: 640px) { .sida { padding: 1rem; overflow-x: auto; } }
        @media print {
          body { margin: 0; }
          .sida { padding: 0 1.5cm; }
          @page { margin: 1.5cm 0; size: A4; }
          nav, footer, .no-print { display: none !important; }
        }
      `}</style>

      <div className="no-print sticky top-0 z-10 flex flex-wrap justify-center gap-2 border-b bg-muted px-4 py-3">
        <Button variant="ghost" size="lg" asChild>
          <Link href={`/mina-sidor/lager/inventering/${i.id}`}>
            <ArrowLeft className="h-4 w-4" />
            Tillbaka
          </Link>
        </Button>
        <Button variant="outline" size="lg" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Skriv ut
        </Button>
      </div>

      <div className="sida">
        {i.rattning?.avslutad && (
          <p className="ersatt">
            ERSATT. Den här listan är rättad och ska inte användas.
          </p>
        )}
        <div className="header">
          <div>
            <p className="namn">{foretag.namn}</p>
            {foretag.orgNummer && <p>Org.nr {foretag.orgNummer}</p>}
          </div>
          <div>
            <h1>Inventeringslista</h1>
            <p>Balansdag: {i.datum}</p>
            <p>
              Avslutad: {i.avslutad}
              {i.arRattning && " (rättning)"}
            </p>
          </div>
        </div>

        <table className="rader">
          <thead>
            <tr>
              <th>Artikel</th>
              <th className="right">Antal</th>
              <th className="right">Inköpspris</th>
              <th className="right">Värde</th>
            </tr>
          </thead>
          <tbody>
            {i.rader.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.benamning}
                  {r.artikelnr && (
                    <span className="litet">Art.nr {r.artikelnr}</span>
                  )}
                </td>
                <td className="right">
                  {antalTillText(r.antal)} {enhetText(r.enhet)}
                </td>
                <td className="right">
                  {r.inkopsprisOre > 0
                    ? fakturaKr(r.inkopsprisOre / 100)
                    : "Saknas"}
                </td>
                <td className="right">
                  {fakturaKr(radvardeOre(r.inkopsprisOre, r.antal) / 100)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summan och underskriften hamnar på samma sida */}
        <div className="avslutning">
          <table className="summa">
            <tbody>
              <tr>
                <td>Lagervärde</td>
                <td>{fakturaKr(varde.anskaffningOre / 100)}</td>
              </tr>
              <tr>
                <td>{SCHABLON_PROCENT} % enligt schablonregeln</td>
                <td>{fakturaKr(varde.schablonOre / 100)}</td>
              </tr>
            </tbody>
          </table>
          <p className="litet" style={{ textAlign: "right" }}>
            Anskaffningsvärde, exkl. moms
          </p>
          <p className="intyg">
            {/* Kan hamna på ett eget blad, så det måste stå vad som intygas */}
            Jag intygar på heder och samvete att inventeringslistan för{" "}
            {foretag.namn} per {i.datum} ({i.rader.length}{" "}
            {i.rader.length === 1 ? "artikel" : "artiklar"}) är riktig.
          </p>
          <div className="underskrift">
            <div>Datum</div>
            <div>Underskrift</div>
            <div className="bred">Namnförtydligande</div>
          </div>
        </div>
      </div>
    </div>
  );
}
