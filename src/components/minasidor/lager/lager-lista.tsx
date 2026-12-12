"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { matcharLagerSok, prisPerEnhet, type LagerListrad } from "@/lib/lager";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { filterChipKlass } from "@/components/minasidor/chip";

/**
 * Kolumnerna på dator. På mindre skärmar är raden två kolumner: namn och pris.
 * Först från lg – vid md tar sidomenyn så mycket plats att namnet försvinner.
 */
const KOLUMNER =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 lg:grid-cols-[minmax(0,1fr)_6rem_7.5rem_7.5rem]";

/** En rad i listan. Hela raden är en länk, så att den är lätt att träffa. */
function Rad({ artikel: a }: { artikel: LagerListrad }) {
  const idag =
    a.dagensPris && prisPerEnhet(a.dagensPris.ore, a.dagensPris.enhet);
  const inkopt =
    a.inkopsprisOre > 0 ? prisPerEnhet(a.inkopsprisOre, a.enhet) : null;
  return (
    <li>
      <Link
        href={`/mina-sidor/lager/${a.id}/redigera`}
        className={cn(
          KOLUMNER,
          "min-h-12 items-center px-4 py-2.5 text-sm transition-colors hover:bg-accent/50",
        )}
      >
        <span className="min-w-0">
          <span className="block font-medium break-words">{a.benamning}</span>
          {/* På mindre skärmar, där kolumnerna inte får plats */}
          {a.artikelnr && (
            <span className="block text-xs text-muted-foreground lg:hidden">
              Art.nr {a.artikelnr}
            </span>
          )}
        </span>

        <span className="text-right tabular-nums lg:hidden">
          {idag && (
            <span className="block font-medium">
              <span className="text-xs font-normal text-muted-foreground">
                Idag
              </span>{" "}
              {idag}
            </span>
          )}
          <span className="block text-xs text-muted-foreground">
            {inkopt ? `Inköpt ${inkopt}` : "Inköpspris saknas"}
          </span>
        </span>

        <span className="hidden text-muted-foreground tabular-nums lg:block">
          {a.artikelnr || "–"}
        </span>
        <span className="hidden text-right font-medium tabular-nums lg:block">
          {idag ?? "–"}
        </span>
        <span className="hidden text-right text-muted-foreground tabular-nums lg:block">
          {inkopt ?? "Saknas"}
        </span>
      </Link>
    </li>
  );
}

export default function LagerLista({ artiklar }: { artiklar: LagerListrad[] }) {
  const [sok, setSok] = useState("");
  const [visaAktiva, setVisaAktiva] = useState(true);

  const q = sok.trim();
  const visade = artiklar.filter(
    (a) => a.aktiv === visaAktiva && matcharLagerSok(a, q),
  );

  const filterknappar = [
    { aktiv: true, label: "Aktiva" },
    { aktiv: false, label: "Inaktiva" },
  ];

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Sök benämning eller artikelnummer..."
          aria-label="Sök i lagret"
          value={sok}
          onChange={(e) => setSok(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {filterknappar.map((f) => (
          <button
            key={f.label}
            type="button"
            aria-pressed={visaAktiva === f.aktiv}
            onClick={() => setVisaAktiva(f.aktiv)}
            className={filterChipKlass(visaAktiva === f.aktiv)}
          >
            {f.label}
            <span className="text-xs opacity-80">
              ({artiklar.filter((a) => a.aktiv === f.aktiv).length})
            </span>
          </button>
        ))}
      </div>

      {visade.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {q
              ? `Inga ${visaAktiva ? "aktiva" : "inaktiva"} artiklar matchar sökningen "${q}".`
              : `Inga ${visaAktiva ? "aktiva" : "inaktiva"} artiklar.`}
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div
            className={cn(
              KOLUMNER,
              "hidden border-b px-4 py-2 text-xs font-medium text-muted-foreground lg:grid",
            )}
          >
            <span>Benämning</span>
            <span>Art.nr</span>
            <span className="text-right">Ahlsell idag</span>
            <span className="text-right">Inköpt för</span>
          </div>
          <ul className="divide-y">
            {visade.map((a) => (
              <Rad key={a.id} artikel={a} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
