"use client";

import { useEffect, useEffectEvent, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Loader2, TriangleAlert } from "lucide-react";
import { anropaAction } from "@/lib/anropa-action";
import { anvandLagretsPris } from "@/lib/inventering-actions";
import { antalSchema, antalTillText, type RakneRad } from "@/lib/inventering";
import { enhetText, prisPerEnhet } from "@/lib/lager";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { decimalFalt, lasDecimal } from "@/components/minasidor/formular";
import type { LokaltAntal } from "./use-sparning";

/** "12,5" → 12.5, tomt → null (inte räknad), annars felmeddelandet. */
function tolkaAntal(text: string): { antal: number | null } | { fel: string } {
  const tal = lasDecimal(text, undefined);
  if (tal === undefined) return { antal: null };
  const parsed = antalSchema.safeParse(tal);
  return parsed.success
    ? { antal: parsed.data }
    : { fel: parsed.error.issues[0].message };
}

const antalText = (antal: number | null, enhet: string) =>
  antal === null
    ? "Inte räknad"
    : `${antalTillText(antal)} ${enhetText(enhet)}`;

/** En artikel att räkna. Antalet sparas när man lämnar fältet. */
export default function RaknaRad({
  inventeringId,
  artikel: a,
  lokalt,
  utkast,
  onUtkast,
  onSpara,
  onAnvandAndra,
}: {
  inventeringId: string;
  /** Med antalet som gäller på skärmen, även om det inte är sparat än */
  artikel: RakneRad;
  lokalt?: LokaltAntal;
  /** Text som inte gick att tolka, och som därför inte är sparad */
  utkast?: string;
  onUtkast: (text: string | null) => void;
  onSpara: (antal: number | null) => void;
  /** Vid en krock: låt antalet från den andra enheten gälla */
  onAnvandAndra: () => void;
}) {
  // Bara medan man skriver. Annars visas det sparade antalet.
  const [text, setText] = useState<string | null>(utkast ?? null);
  const [isPending, startTransition] = useTransition();

  const visas = text ?? (a.antal === null ? "" : antalTillText(a.antal));
  const tolkat = utkast === undefined ? null : tolkaAntal(utkast);
  const fel = tolkat && "fel" in tolkat ? tolkat.fel : null;
  const felId = `fel-${a.artikelId}`;
  const krock = lokalt?.status === "krock";
  const skiljerSig =
    a.lagretsPrisOre !== a.inkopsprisOre ||
    enhetText(a.lagretsEnhet) !== enhetText(a.enhet);

  function lamna() {
    if (text === null) return;
    const nytt = tolkaAntal(text);
    if ("fel" in nytt) {
      onUtkast(text);
      return;
    }
    onUtkast(null);
    setText(null);
    // Samma antal en gång till är ett nytt försök, om det inte gick fram
    if (nytt.antal !== a.antal || lokalt?.status === "fel") onSpara(nytt.antal);
  }

  // På iPhone behåller fältet fokus när man trycker på en länk eller ett
  // filter. Försvinner raden då kommer ingen blur, så spara här också.
  const vidBorttagning = useEffectEvent(lamna);
  useEffect(() => () => vidBorttagning(), []);

  function anvandAndra() {
    setText(null);
    onUtkast(null);
    onAnvandAndra();
  }

  function anvandPris() {
    startTransition(async () => {
      const result = await anropaAction(() =>
        anvandLagretsPris(inventeringId, a.artikelId),
      );
      if (!result.ok) toast.error(result.error);
    });
  }

  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium break-words">{a.benamning}</p>
          <p className="text-xs text-muted-foreground">
            {a.artikelnr && <>Art.nr {a.artikelnr} · </>}
            {a.inkopsprisOre > 0 ? (
              <span className="whitespace-nowrap tabular-nums">
                {prisPerEnhet(a.inkopsprisOre, a.enhet)}
              </span>
            ) : (
              <span className="text-varning">Inköpspris saknas</span>
            )}
          </p>
          {a.lagretsPrisOre === 0 && a.inkopsprisOre === 0 && (
            <Link
              href={`/mina-sidor/lager/${a.artikelId}/redigera?inventering=${inventeringId}`}
              className="inline-flex min-h-9 items-center text-xs font-medium underline"
            >
              Ange pris
            </Link>
          )}
          {/* Bara i en rättning: de gamla priserna gäller om man inte byter */}
          {skiljerSig && a.antal !== null && (
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              I lagret nu {prisPerEnhet(a.lagretsPrisOre, a.lagretsEnhet)}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={anvandPris}
                disabled={isPending}
              >
                Använd
              </Button>
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Input
            {...decimalFalt}
            data-antal
            enterKeyHint="next"
            value={visas}
            onChange={(e) => setText(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={lamna}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              // Nästa artikel. Antalet sparas när fältet lämnas.
              const falt = [
                ...document.querySelectorAll<HTMLInputElement>("[data-antal]"),
              ];
              const nasta = falt[falt.indexOf(e.currentTarget) + 1];
              if (nasta) nasta.focus();
              else e.currentTarget.blur();
            }}
            aria-label={`Antal ${a.benamning}`}
            aria-invalid={fel ? true : undefined}
            aria-describedby={fel ? felId : undefined}
            className="h-12 w-20 text-right text-lg tabular-nums md:text-lg"
          />
          <span className="flex w-7 flex-col text-sm text-muted-foreground">
            {/* Plats för ikonen även när den saknas, så att raden inte hoppar */}
            <span className="h-5">
              {lokalt?.status === "fel" || krock || fel ? (
                <TriangleAlert
                  className="h-5 w-5 text-varning"
                  aria-label="Inte sparat"
                />
              ) : lokalt?.status === "sparar" ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-label="Sparar" />
              ) : (
                a.antal !== null && (
                  <Check className="h-5 w-5 text-ok" aria-label="Räknad" />
                )
              )}
            </span>
            {enhetText(a.enhet)}
          </span>
        </div>
      </div>
      {(fel || lokalt?.status === "fel") && (
        <p
          id={felId}
          className={cn(
            "mt-1 text-right text-xs",
            fel ? "text-destructive" : "text-varning",
          )}
        >
          {fel ?? lokalt?.skal ?? "Inte sparat. Skickas igen automatiskt."}
        </p>
      )}
      {krock && !fel && (
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2 text-sm text-varning">
          <span>Omräknad på en annan enhet. Vad gäller?</span>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={anvandAndra}
          >
            {antalText(lokalt.annat ?? null, a.enhet)} (andra enheten)
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onSpara(a.antal)}
          >
            {antalText(a.antal, a.enhet)} (här)
          </Button>
        </div>
      )}
    </li>
  );
}
