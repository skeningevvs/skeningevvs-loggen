"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { anropaAction } from "@/lib/anropa-action";
import { startaInventering } from "@/lib/inventering-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/minasidor/formular";

export default function StartaForm({ balansdag }: { balansdag: string }) {
  const router = useRouter();
  const [datum, setDatum] = useState(balansdag);
  const [isPending, startTransition] = useTransition();

  function starta(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await anropaAction(() => startaInventering(datum));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      router.push(`/mina-sidor/lager/inventering/${result.id}`);
    });
  }

  return (
    <form
      onSubmit={starta}
      className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <Field label="Balansdag" htmlFor="balansdag">
        <Input
          id="balansdag"
          type="date"
          value={datum}
          onChange={(e) => setDatum(e.target.value)}
          className="sm:w-44"
        />
        <p className="text-xs text-muted-foreground">
          Räkenskapsårets sista dag, som lagervärdet gäller.
        </p>
      </Field>
      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? "Startar..." : "Starta inventering"}
      </Button>
    </form>
  );
}
