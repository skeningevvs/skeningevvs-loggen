import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getInventeringar } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import { idagISverige } from "@/lib/datum";
import { fakturaKr } from "@/lib/faktura";
import { foreslagenBalansdag } from "@/lib/inventering";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Chip } from "@/components/minasidor/chip";
import { Sida, SidHuvud, SidLaddar } from "@/components/minasidor/sida";
import StartaForm from "@/components/minasidor/lager/inventering/starta-form";

export default function InventeringarPage() {
  return (
    <Sida>
      <Suspense fallback={<SidLaddar />}>
        <InventeringarInnehall />
      </Suspense>
    </Sida>
  );
}

async function InventeringarInnehall() {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const { pagaende, avslutade } = await getInventeringar();

  return (
    <>
      <SidHuvud
        titel="Inventering"
        beskrivning="Räkna förrådet inför bokslutet och få lagervärdet uträknat."
        tillbaka={{ href: "/mina-sidor/lager", text: "Lager" }}
      />

      <Card>
        <CardContent>
          {pagaende ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">
                  {pagaende.arRattning ? "Rättning pågår" : "Inventering pågår"}
                </p>
                <p className="text-sm text-muted-foreground">
                  Balansdag {pagaende.datum} · {pagaende.raknade} av{" "}
                  {pagaende.totalt} räknade
                </p>
              </div>
              <Button size="lg" asChild>
                <Link href={`/mina-sidor/lager/inventering/${pagaende.id}`}>
                  Fortsätt räkna
                </Link>
              </Button>
            </div>
          ) : (
            <StartaForm balansdag={foreslagenBalansdag(idagISverige())} />
          )}
        </CardContent>
      </Card>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Tidigare</h2>
      {avslutade.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Inga avslutade inventeringar än.
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {avslutade.map((i) => (
            <li key={i.id}>
              <Link
                href={`/mina-sidor/lager/inventering/${i.id}`}
                className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 text-sm transition-colors hover:bg-accent/50"
              >
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {i.datum}
                    {i.ersatt && <Chip ton="fel">Ersatt</Chip>}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {i.antalRader === 1
                      ? "1 artikel"
                      : `${i.antalRader} artiklar`}{" "}
                    · avslutad {i.avslutad}
                  </span>
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap tabular-nums",
                    i.ersatt
                      ? "text-muted-foreground line-through"
                      : "font-medium",
                  )}
                >
                  {fakturaKr(i.vardeOre / 100)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
