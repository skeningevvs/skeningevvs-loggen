"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { anropaAction } from "@/lib/anropa-action";
import { fakturaKr } from "@/lib/faktura";
import {
  avslutaInventering,
  sattRestenTillNoll,
} from "@/lib/inventering-actions";
import {
  lagervarde,
  saknarPris,
  SCHABLON_PROCENT,
  type RakneRad,
} from "@/lib/inventering";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SumRow } from "@/components/minasidor/formular";
import { glomOsparade } from "./use-sparning";

const artiklarText = (n: number) => (n === 1 ? "1 artikel" : `${n} artiklar`);

/** Avslutar inventeringen, i två steg om något inte är räknat än. */
export default function AvslutaKnapp({
  inventeringId,
  artiklar,
  osparade,
  krockar,
  ogiltiga,
  onNollade,
}: {
  inventeringId: string;
  artiklar: RakneRad[];
  osparade: number;
  /** Omräknade på en annan enhet, där användaren inte har valt än */
  krockar: number;
  ogiltiga: number;
  onNollade: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const raknade = artiklar.flatMap((a) =>
    a.antal === null ? [] : [{ ...a, antal: a.antal }],
  );
  const kvar = artiklar.length - raknade.length;
  const utanPris = saknarPris(raknade);
  const varde = lagervarde(raknade);

  function nolla() {
    startTransition(async () => {
      const result = await anropaAction(() =>
        sattRestenTillNoll(inventeringId),
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onNollade();
    });
  }

  function avsluta() {
    startTransition(async () => {
      const result = await anropaAction(() =>
        avslutaInventering(inventeringId, {
          antalRader: raknade.length,
          anskaffningOre: varde.anskaffningOre,
        }),
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      glomOsparade(inventeringId);
      toast.success("Inventeringen är avslutad");
      window.scrollTo({ top: 0 });
    });
  }

  const hinder =
    ogiltiga > 0
      ? "Ett antal går inte att läsa. Rätta fältet med rött fel först."
      : krockar > 0
        ? "En artikel är omräknad på en annan enhet. Välj vilket antal som gäller först."
        : osparade > 0
          ? "Allt är inte sparat än. Vänta tills det har skickats."
          : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" disabled={artiklar.length === 0}>
          Avsluta
        </Button>
      </DialogTrigger>
      <DialogContent>
        {hinder ? (
          <DialogHeader>
            <DialogTitle>Inte klar än</DialogTitle>
            <DialogDescription>{hinder}</DialogDescription>
          </DialogHeader>
        ) : kvar > 0 ? (
          <>
            <DialogHeader>
              <DialogTitle>
                {artiklarText(kvar)} är inte {kvar === 1 ? "räknad" : "räknade"}
              </DialogTitle>
              <DialogDescription>
                Räkna dem först. Är de slut i förrådet kan du sätta alla som är
                kvar till 0.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                size="lg"
                onClick={nolla}
                disabled={isPending}
              >
                {isPending ? "Sparar..." : `Sätt ${kvar} till 0`}
              </Button>
              <Button size="lg" onClick={() => setOpen(false)}>
                Fortsätt räkna
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Avsluta inventeringen?</DialogTitle>
              <DialogDescription>
                Sedan går den inte att ändra. Blev något fel kan du göra en
                rättning.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 text-sm">
              <SumRow label="Räknade artiklar" value={String(raknade.length)} />
              <SumRow
                label="Lagervärde"
                value={fakturaKr(varde.anskaffningOre / 100)}
              />
              <SumRow
                label={`${SCHABLON_PROCENT} % (schablonregeln)`}
                value={fakturaKr(varde.schablonOre / 100)}
              />
            </div>
            {utanPris.length > 0 && (
              <div
                role="alert"
                className="rounded-lg border border-varning/30 bg-varning/10 px-3 py-2 text-sm text-varning"
              >
                {artiklarText(utanPris.length)} saknar inköpspris och räknas som
                0 kr:{" "}
                {utanPris
                  .slice(0, 5)
                  .map((a) => a.benamning)
                  .join(", ")}
                {utanPris.length > 5 && ` och ${utanPris.length - 5} till`}.
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                size="lg"
                onClick={() => setOpen(false)}
              >
                Fortsätt räkna
              </Button>
              <Button size="lg" onClick={avsluta} disabled={isPending}>
                {isPending ? "Avslutar..." : "Avsluta inventeringen"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
