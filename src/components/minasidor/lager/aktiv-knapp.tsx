"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Archive, ArchiveRestore } from "lucide-react";
import { anropaAction } from "@/lib/anropa-action";
import { setLagerArtikelAktiv } from "@/lib/lager-actions";
import { Button } from "@/components/ui/button";

/**
 * Inaktiverar eller aktiverar en lagerartikel. Ingen bekräftelseruta – det
 * går att ångra med samma knapp, och det som är ifyllt i formuläret ligger kvar.
 */
export default function AktivKnapp({
  id,
  aktiv,
}: {
  id: string;
  aktiv: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function vaxla() {
    startTransition(async () => {
      const result = await anropaAction(() => setLagerArtikelAktiv(id, !aktiv));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(aktiv ? "Artikeln är inaktiv" : "Artikeln är aktiv igen");
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={vaxla}
      disabled={isPending}
    >
      {aktiv ? (
        <Archive className="h-4 w-4" aria-hidden />
      ) : (
        <ArchiveRestore className="h-4 w-4" aria-hidden />
      )}
      {aktiv ? "Inaktivera" : "Aktivera igen"}
    </Button>
  );
}
