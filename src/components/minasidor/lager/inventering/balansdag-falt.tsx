"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { anropaAction } from "@/lib/anropa-action";
import { andraBalansdag } from "@/lib/inventering-actions";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/minasidor/formular";

/** Balansdagen går att ändra tills inventeringen avslutas. */
export default function BalansdagFalt({
  inventeringId,
  datum,
}: {
  inventeringId: string;
  datum: string;
}) {
  const [varde, setVarde] = useState(datum);
  const [isPending, startTransition] = useTransition();

  function spara() {
    if (varde === datum) return;
    startTransition(async () => {
      const result = await anropaAction(() =>
        andraBalansdag(inventeringId, varde),
      );
      if (!result.ok) {
        toast.error(result.error);
        // Visa datumet som faktiskt gäller
        setVarde(datum);
        return;
      }
      toast.success("Balansdagen är ändrad");
    });
  }

  return (
    <Field label="Balansdag" htmlFor="balansdag">
      <Input
        id="balansdag"
        type="date"
        value={varde}
        onChange={(e) => setVarde(e.target.value)}
        onBlur={spara}
        disabled={isPending}
        className="w-44"
      />
    </Field>
  );
}
