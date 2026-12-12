import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server-hjalp";
import { Sida, SidHuvud, SidLaddar } from "@/components/minasidor/sida";
import LagerForm from "@/components/minasidor/lager/lager-form";

export default function NyLagerArtikelPage() {
  return (
    <Sida>
      <Suspense fallback={<SidLaddar />}>
        <NyLagerArtikelInnehall />
      </Suspense>
    </Sida>
  );
}

async function NyLagerArtikelInnehall() {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  return (
    <>
      <SidHuvud
        titel="Ny artikel"
        beskrivning="Lägg till material som finns i förrådet."
        tillbaka={{ href: "/mina-sidor/lager", text: "Lager" }}
      />
      <LagerForm />
    </>
  );
}
