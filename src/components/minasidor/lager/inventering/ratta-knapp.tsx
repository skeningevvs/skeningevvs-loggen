"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { anropaAction } from "@/lib/anropa-action";
import { rattaInventering } from "@/lib/inventering-actions";
import { Button } from "@/components/ui/button";

/** Startar en ny inventering som rättar den här, med allt ifyllt. */
export default function RattaKnapp({
  inventeringId,
}: {
  inventeringId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function ratta() {
    startTransition(async () => {
      const result = await anropaAction(() => rattaInventering(inventeringId));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.push(`/mina-sidor/lager/inventering/${result.id}`);
    });
  }

  return (
    <Button variant="outline" onClick={ratta} disabled={isPending}>
      <Pencil className="h-4 w-4" aria-hidden />
      {isPending ? "Öppnar..." : "Rätta"}
    </Button>
  );
}
