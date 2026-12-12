import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";
import { getLagerArtiklar } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sida, SidHuvud, SidLaddar } from "@/components/minasidor/sida";
import LagerLista from "@/components/minasidor/lager/lager-lista";

export default function LagerPage() {
  return (
    <Sida bredd="normal">
      <Suspense fallback={<SidLaddar />}>
        <LagerInnehall />
      </Suspense>
    </Sida>
  );
}

async function LagerInnehall() {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const artiklar = await getLagerArtiklar();

  return (
    <>
      <SidHuvud
        titel="Lager"
        beskrivning="Material i förrådet. Alla priser är exkl. moms."
        atgard={
          <>
            <Button variant="outline" asChild>
              <Link href="/mina-sidor/lager/inventering">
                <ClipboardList className="h-4 w-4" />
                Inventering
              </Link>
            </Button>
            <Button asChild>
              <Link href="/mina-sidor/lager/ny">
                <Plus className="h-4 w-4" />
                Ny artikel
              </Link>
            </Button>
          </>
        }
      />

      {artiklar.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Inget i lagret ännu.{" "}
            <Link
              href="/mina-sidor/lager/ny"
              className="underline hover:text-foreground"
            >
              Lägg till din första artikel
            </Link>
            .
          </CardContent>
        </Card>
      ) : (
        <LagerLista artiklar={artiklar} />
      )}
    </>
  );
}
