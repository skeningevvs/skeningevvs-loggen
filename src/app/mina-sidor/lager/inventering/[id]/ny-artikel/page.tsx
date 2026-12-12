import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getPagaendeInventering } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import { Sida, SidHuvud, SidLaddar } from "@/components/minasidor/sida";
import LagerForm from "@/components/minasidor/lager/lager-form";

type Props = { params: Promise<{ id: string }> };

export default function NyArtikelIInventeringPage({ params }: Props) {
  return (
    <Sida>
      <Suspense fallback={<SidLaddar />}>
        <NyArtikelInnehall params={params} />
      </Suspense>
    </Sida>
  );
}

async function NyArtikelInnehall({ params }: Props) {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const { id } = await params;
  const inventering = await getPagaendeInventering(id);
  if (!inventering) notFound();

  return (
    <>
      <SidHuvud
        titel="Ny artikel"
        beskrivning="Läggs till i lagret och räknas i inventeringen på en gång."
        tillbaka={{
          href: `/mina-sidor/lager/inventering/${inventering.id}`,
          text: "Inventering",
        }}
      />
      <LagerForm inventeringId={inventering.id} />
    </>
  );
}
