"use client";

import { useRef, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Hash, Package, Receipt, Ruler, Tag } from "lucide-react";

import { anropaAction } from "@/lib/anropa-action";
import { createLagerArtikel, updateLagerArtikel } from "@/lib/lager-actions";
import {
  lagerArtikelSchema,
  type LagerArtikel,
  type LagerArtikelInput,
} from "@/lib/lager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  decimalFalt,
  Field,
  FormKnappar,
  FormSection,
  tomtBlirInget,
  useScrollaTillForstaFel,
} from "@/components/minasidor/formular";
import AhlsellSok from "@/components/minasidor/jobb/ahlsell-sok";

type FormInput = z.input<typeof lagerArtikelSchema>;

/** Ny artikel, eller redigering om `artikel` skickas med. */
export default function LagerForm({ artikel }: { artikel?: LagerArtikel }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, submitCount },
  } = useForm<FormInput, unknown, LagerArtikelInput>({
    resolver: zodResolver(lagerArtikelSchema),
    defaultValues: {
      benamning: artikel?.benamning ?? "",
      artikelnr: artikel?.artikelnr ?? "",
      enhet: artikel?.enhet ?? "",
      inkopspris: artikel ? artikel.inkopsprisOre / 100 : undefined,
    },
  });
  useScrollaTillForstaFel(formRef, submitCount);

  function onSubmit(data: LagerArtikelInput) {
    startTransition(async () => {
      const result = await anropaAction(() =>
        artikel
          ? updateLagerArtikel(artikel.id, data)
          : createLagerArtikel(data),
      );
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(artikel ? "Artikeln är uppdaterad" : "Artikeln är sparad");
      router.push("/mina-sidor/lager");
    });
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
    >
      <FormSection
        icon={Package}
        title="Artikel"
        description={
          artikel
            ? undefined
            : "Sök hos Ahlsell så fylls uppgifterna i, eller skriv dem själv."
        }
      >
        {/* Bara på en ny artikel – ett val skriver över inköpspriset */}
        {!artikel && (
          <AhlsellSok
            onValj={(t) => {
              const val = { shouldDirty: true, shouldValidate: true };
              setValue("benamning", t.benamning, val);
              setValue("artikelnr", t.artikelnr, val);
              setValue("enhet", t.enhet, val);
              // 0 = pris på begäran. Töm fältet, så att priset från en
              // tidigare vald artikel inte blir kvar.
              setValue(
                "inkopspris",
                t.nettoprisOre > 0 ? t.nettoprisOre / 100 : undefined,
                val,
              );
            }}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Benämning *"
            htmlFor="benamning"
            icon={<Tag className="h-3.5 w-3.5" />}
            error={errors.benamning?.message}
            className="sm:col-span-2"
          >
            <Input
              id="benamning"
              {...register("benamning")}
              placeholder="T.ex. Kopparrör 15 mm"
            />
          </Field>
          <Field
            label="Artikelnummer"
            htmlFor="artikelnr"
            icon={<Hash className="h-3.5 w-3.5" />}
            error={errors.artikelnr?.message}
          >
            <Input
              id="artikelnr"
              {...register("artikelnr")}
              autoComplete="off"
              placeholder="Lämna tomt om det saknas"
            />
            <p className="text-xs text-muted-foreground">
              Med Ahlsells nummer visas deras pris idag i listan.
            </p>
          </Field>
          <Field
            label="Enhet"
            htmlFor="enhet"
            icon={<Ruler className="h-3.5 w-3.5" />}
            error={errors.enhet?.message}
          >
            <Input
              id="enhet"
              {...register("enhet")}
              autoComplete="off"
              placeholder="T.ex. st eller m"
            />
          </Field>
          <Field
            label="Inköpspris per enhet (kr, exkl. moms)"
            htmlFor="inkopspris"
            icon={<Receipt className="h-3.5 w-3.5" />}
            error={errors.inkopspris?.message}
          >
            <Input
              id="inkopspris"
              {...decimalFalt}
              {...register("inkopspris", tomtBlirInget)}
              placeholder="0"
            />
            <p className="text-xs text-muted-foreground">
              Vad du betalade. Ändras inte när en ny prislista läses in.
            </p>
          </Field>
        </div>
      </FormSection>

      <FormKnappar>
        <Button variant="outline" size="lg" asChild>
          <Link
            href="/mina-sidor/lager"
            onClick={(e) => {
              if (isDirty && !window.confirm("Vill du lämna utan att spara?")) {
                e.preventDefault();
              }
            }}
          >
            Avbryt
          </Link>
        </Button>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? "Sparar..." : "Spara artikel"}
        </Button>
      </FormKnappar>
    </form>
  );
}
