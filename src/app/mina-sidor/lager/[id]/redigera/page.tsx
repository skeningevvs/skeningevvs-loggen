import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { getLagerArtikel } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import {
  InfoRuta,
  Sida,
  SidHuvud,
  SidLaddar,
} from "@/components/minasidor/sida";
import AktivKnapp from "@/components/minasidor/lager/aktiv-knapp";
import LagerForm from "@/components/minasidor/lager/lager-form";
import TaBortKnapp from "@/components/minasidor/lager/ta-bort-knapp";

type Props = {
  params: Promise<{ id: string }>;
  /** Satt när man kom hit från en inventering, för att ange ett pris */
  searchParams: Promise<{ inventering?: string | string[] }>;
};

export default function RedigeraLagerArtikelPage(props: Props) {
  return (
    <Sida>
      <Suspense fallback={<SidLaddar />}>
        <RedigeraLagerArtikelInnehall {...props} />
      </Suspense>
    </Sida>
  );
}

async function RedigeraLagerArtikelInnehall({ params, searchParams }: Props) {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const { id } = await params;
  const artikel = await getLagerArtikel(id);
  if (!artikel) notFound();
  const { inventering } = await searchParams;
  const inventeringId =
    typeof inventering === "string" && inventering ? inventering : undefined;

  return (
    <>
      <SidHuvud
        titel="Redigera artikel"
        beskrivning={artikel.benamning}
        tillbaka={
          inventeringId
            ? {
                href: `/mina-sidor/lager/inventering/${encodeURIComponent(inventeringId)}`,
                text: "Inventering",
              }
            : { href: "/mina-sidor/lager", text: "Lager" }
        }
        atgard={
          <>
            <AktivKnapp id={artikel.id} aktiv={artikel.aktiv} />
            <TaBortKnapp id={artikel.id} benamning={artikel.benamning} />
          </>
        }
      />
      {!artikel.aktiv && (
        <InfoRuta>
          Artikeln är inaktiv och visas bara under Inaktiva i lagret.
        </InfoRuta>
      )}
      <LagerForm artikel={artikel} inventeringId={inventeringId} />
    </>
  );
}
