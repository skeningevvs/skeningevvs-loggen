"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { anropaAction } from "@/lib/anropa-action";
import { deleteLagerArtikel } from "@/lib/lager-actions";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function TaBortKnapp({
  id,
  benamning,
}: {
  id: string;
  benamning: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function taBort() {
    startTransition(async () => {
      const result = await anropaAction(() => deleteLagerArtikel(id));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Artikeln är borttagen");
      // replace, så att Tillbaka inte leder till en artikel som inte finns
      // Ingen refresh() efteråt: då fullföljs aldrig sidbytet. Sidan hämtas
      // ändå på nytt när man kommer till den.
      router.replace("/mina-sidor/lager");
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline" disabled={isPending}>
          <Trash2 className="h-4 w-4" aria-hidden />
          Ta bort
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ta bort artikeln?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">{benamning}</span> tas
            bort ur lagret. Det går inte att ångra. Har ni bara slut på den kan
            du inaktivera den i stället.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Avbryt</AlertDialogCancel>
          <AlertDialogAction
            onClick={taBort}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            Ta bort
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
