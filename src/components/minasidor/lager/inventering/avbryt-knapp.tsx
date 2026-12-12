"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { anropaAction } from "@/lib/anropa-action";
import { avbrytInventering } from "@/lib/inventering-actions";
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
import { glomOsparade } from "./use-sparning";

/** Tar bort en inventering som pågår, med allt som räknats i den. */
export default function AvbrytKnapp({
  inventeringId,
  arRattning,
  raknade,
}: {
  inventeringId: string;
  arRattning: boolean;
  raknade: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function taBort() {
    startTransition(async () => {
      const result = await anropaAction(() => avbrytInventering(inventeringId));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      glomOsparade(inventeringId);
      toast.success(
        arRattning ? "Rättningen är borttagen" : "Inventeringen är borttagen",
      );
      // replace, så att Tillbaka inte leder till något som inte finns
      // Ingen refresh() efteråt: då fullföljs aldrig sidbytet. Sidan hämtas
      // ändå på nytt när man kommer till den.
      router.replace("/mina-sidor/lager/inventering");
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" disabled={isPending}>
          <Trash2 className="h-4 w-4" aria-hidden />
          Ta bort
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Ta bort {arRattning ? "rättningen" : "inventeringen"}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {arRattning
              ? "Ändringarna försvinner, och den gamla inventeringen fortsätter att gälla."
              : raknade > 0
                ? `Det du har räknat (${raknade === 1 ? "1 artikel" : `${raknade} artiklar`}) försvinner. Artiklarna finns kvar i lagret.`
                : "Inget är räknat än. Artiklarna finns kvar i lagret."}{" "}
            Det går inte att ångra.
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
