import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getAvslutadInventering, getCompanySettings } from "@/lib/queries";
import { getSession } from "@/lib/server-hjalp";
import SkrivUtInventering from "@/components/minasidor/lager/inventering/skriv-ut-inventering";

type Props = { params: Promise<{ id: string }> };

export default function SkrivUtInventeringPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="animate-pulse h-screen bg-muted" />}>
      <SkrivUtInnehall params={params} />
    </Suspense>
  );
}

async function SkrivUtInnehall({ params }: Props) {
  const session = await getSession();
  if (!session?.user) redirect("/logga-in");

  const { id } = await params;
  const [inventering, company] = await Promise.all([
    getAvslutadInventering(id),
    getCompanySettings(),
  ]);
  if (!inventering || !company) notFound();

  return (
    <SkrivUtInventering
      inventering={inventering}
      foretag={{ namn: company.name, orgNummer: company.orgNummer }}
    />
  );
}
