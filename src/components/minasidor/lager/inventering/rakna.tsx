"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type { PagaendeInventering } from "@/lib/inventering";
import { matcharLagerSok } from "@/lib/lager";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { filterChipKlass } from "@/components/minasidor/chip";
import { FormKnappar } from "@/components/minasidor/formular";
import { InfoRuta, SidHuvud } from "@/components/minasidor/sida";
import AvbrytKnapp from "./avbryt-knapp";
import AvslutaKnapp from "./avsluta-knapp";
import BalansdagFalt from "./balansdag-falt";
import RaknaRad from "./rakna-rad";
import { useSparning } from "./use-sparning";

type Filter = "kvar" | "raknade" | "alla";

/** Räkna förrådet: en rad per artikel, och det räknade sparas efter hand. */
export default function Rakna({
  inventering,
}: {
  inventering: PagaendeInventering;
}) {
  const { lokala, spara, anvandAndra, forsokIgen } = useSparning(
    inventering.id,
    inventering.artiklar,
  );
  // Text som inte gick att tolka, per artikel. Stoppar avslutet.
  const [utkast, setUtkast] = useState<Record<string, string>>({});
  const [sok, setSok] = useState("");

  // Det som står på skärmen, även om det inte är sparat än
  const artiklar = inventering.artiklar.map((a) => {
    const lokalt = lokala[a.artikelId];
    return lokalt ? { ...a, antal: lokalt.antal } : a;
  });
  const kvar = artiklar.filter((a) => a.antal === null);
  const raknade = artiklar.length - kvar.length;
  const statusar = Object.values(lokala).map((l) => l?.status);
  const misslyckade = statusar.filter((s) => s === "fel").length;
  const krockar = statusar.filter((s) => s === "krock").length;
  const skal = Object.values(lokala).find((l) => l?.skal)?.skal;
  const ogiltiga = artiklar.filter((a) => a.artikelId in utkast).length;

  const [filter, setFilter] = useState<Filter>(kvar.length ? "kvar" : "alla");
  // Vilka som var kvar när filtret valdes. En rad ska inte försvinna i samma
  // stund som den är räknad – då flyttas nästa fält medan man trycker på det.
  const [visadeKvar, setVisadeKvar] = useState(
    () => new Set(kvar.map((a) => a.artikelId)),
  );

  function valjFilter(f: Filter) {
    setFilter(f);
    setVisadeKvar(new Set(kvar.map((a) => a.artikelId)));
  }

  function andraUtkast(artikelId: string, text: string | null) {
    setUtkast((u) => {
      const ny = { ...u };
      if (text === null) delete ny[artikelId];
      else ny[artikelId] = text;
      return ny;
    });
  }

  const q = sok.trim();
  const traffar = artiklar.filter((a) => matcharLagerSok(a, q));
  const visade = artiklar.filter((a) => {
    // Det som stoppar avslutet syns alltid, oavsett filter och sökning
    if (lokala[a.artikelId]?.status === "krock" || a.artikelId in utkast)
      return true;
    if (!matcharLagerSok(a, q)) return false;
    if (filter === "alla") return true;
    if (filter === "raknade") return a.antal !== null;
    return a.antal === null || visadeKvar.has(a.artikelId);
  });

  const filterknappar: { varde: Filter; label: string; antal: number }[] = [
    { varde: "kvar", label: "Kvar", antal: kvar.length },
    { varde: "raknade", label: "Räknade", antal: raknade },
    { varde: "alla", label: "Alla", antal: artiklar.length },
  ];

  return (
    <>
      <SidHuvud
        titel={inventering.rattarDatum ? "Rätta inventering" : "Räkna förrådet"}
        beskrivning={
          <span aria-live="polite">
            {raknade} av {artiklar.length} artiklar räknade ·{" "}
            <span className="whitespace-nowrap">
              balansdag {inventering.datum}
            </span>
          </span>
        }
        tillbaka={{
          href: "/mina-sidor/lager/inventering",
          text: "Inventering",
        }}
      />

      {inventering.rattarDatum && (
        <InfoRuta>
          Rättar inventeringen per {inventering.rattarDatum}. Antal och priser
          är hämtade därifrån. Ändra det som blev fel. Den gamla finns kvar och
          märks som ersatt när du avslutar.
        </InfoRuta>
      )}
      {misslyckade > 0 && (
        <InfoRuta ton="varning">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {misslyckade === 1
                ? "1 antal är inte sparat."
                : `${misslyckade} antal är inte sparade.`}{" "}
              {skal
                ? `${skal}.`.replace(/\.\.$/, ".")
                : "Det ligger kvar på den här enheten och skickas igen automatiskt."}
            </span>
            <Button variant="outline" size="lg" onClick={forsokIgen}>
              Försök nu
            </Button>
          </div>
        </InfoRuta>
      )}

      {krockar > 0 && (
        <InfoRuta ton="varning">
          {krockar === 1
            ? "1 artikel är omräknad på en annan enhet."
            : `${krockar} artiklar är omräknade på en annan enhet.`}{" "}
          Välj vilket antal som gäller i listan.
        </InfoRuta>
      )}

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Sök benämning eller artikelnummer..."
            aria-label="Sök bland artiklarna"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            className="h-11 pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {filterknappar.map((f) => (
            <button
              key={f.varde}
              type="button"
              aria-pressed={filter === f.varde}
              onClick={() => valjFilter(f.varde)}
              className={filterChipKlass(filter === f.varde)}
            >
              {f.label}
              <span className="text-xs opacity-80">({f.antal})</span>
            </button>
          ))}
        </div>

        {visade.length === 0 ? (
          <Card>
            <CardContent className="space-y-3 py-10 text-center text-muted-foreground">
              {artiklar.length === 0 ? (
                <p>
                  Lagret är tomt. Lägg till artiklarna medan du går runt och
                  räknar.
                </p>
              ) : q ? (
                <p>
                  Inga artiklar matchar &quot;{q}&quot;
                  {filter === "kvar" && " bland de som är kvar"}
                  {filter === "raknade" && " bland de räknade"}.
                </p>
              ) : filter === "kvar" ? (
                <p>Allt är räknat. Avsluta inventeringen när du är klar.</p>
              ) : (
                <p>Inget är räknat än.</p>
              )}
              {/* Redan räknad? Visa den, så att den inte läggs in en gång till */}
              {q && traffar.length > 0 && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => valjFilter("alla")}
                >
                  Visa {traffar.length} bland alla
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {visade.map((a) => (
              <RaknaRad
                key={a.artikelId}
                inventeringId={inventering.id}
                artikel={a}
                lokalt={lokala[a.artikelId]}
                utkast={utkast[a.artikelId]}
                onUtkast={(text) => andraUtkast(a.artikelId, text)}
                onSpara={(antal) => spara(a.artikelId, antal)}
                onAnvandAndra={() => anvandAndra(a.artikelId)}
              />
            ))}
          </ul>
        )}

        <FormKnappar>
          <Button variant="outline" size="lg" asChild>
            <Link
              href={`/mina-sidor/lager/inventering/${inventering.id}/ny-artikel`}
            >
              <Plus className="h-4 w-4" />
              Ny artikel
            </Link>
          </Button>
          <AvslutaKnapp
            inventeringId={inventering.id}
            artiklar={artiklar}
            osparade={statusar.filter((s) => s !== "sparat").length}
            krockar={krockar}
            ogiltiga={ogiltiga}
            onNollade={() => setVisadeKvar(new Set())}
          />
        </FormKnappar>

        {/* Behövs sällan, så det står under listan */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-t pt-4">
          <BalansdagFalt
            key={inventering.datum}
            inventeringId={inventering.id}
            datum={inventering.datum}
          />
          <AvbrytKnapp
            inventeringId={inventering.id}
            arRattning={inventering.rattarDatum !== null}
            raknade={raknade}
          />
        </div>
      </div>
    </>
  );
}
