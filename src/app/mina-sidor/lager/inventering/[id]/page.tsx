import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getAvslutadInventering, getPagaendeInventering } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import { Sida, SidLaddar } from "@/components/minasidor/sida";
import Avslutad from "@/components/minasidor/lager/inventering/avslutad";
import Rakna from "@/components/minasidor/lager/inventering/rakna";

type Props = { params: Promise<{ id: string }> };

export default function InventeringPage({ params }: Props) {
  return (
    <Sida>
      <Suspense fallback={<SidLaddar />}>
        <InventeringInnehall params={params} />
      </Suspense>
    </Sida>
  );
}

async function InventeringInnehall({ params }: Props) {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const { id } = await params;
  const pagaende = await getPagaendeInventering(id);
  if (pagaende) return <Rakna key={id} inventering={pagaende} />;

  const avslutad = await getAvslutadInventering(id);
  if (!avslutad) notFound();
  return <Avslutad inventering={avslutad} />;
}
