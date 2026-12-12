"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import {
  ClipboardList,
  Hash,
  Package,
  Receipt,
  Ruler,
  Tag,
} from "lucide-react";

import { anropaAction } from "@/lib/anropa-action";
import { createLagerArtikel, updateLagerArtikel } from "@/lib/lager-actions";
import { antalSchema } from "@/lib/inventering";
import { raknaNyArtikel } from "@/lib/inventering-actions";
import { lagerArtikelSchema, type LagerArtikel } from "@/lib/lager";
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

// Antalet finns bara när en ny artikel läggs till under en inventering, och
// måste fyllas i då. Ett tomt fält är undefined, som standardvärdet. Annars
// tror formuläret att något är ändrat och frågar om man vill lämna det.
const formSchema = (raknas: boolean) =>
  lagerArtikelSchema.extend({
    antal: antalSchema
      .optional()
      .refine((n) => !raknas || n !== undefined, "Ange ett antal"),
  });
type FormInput = z.input<ReturnType<typeof formSchema>>;
type FormData = z.output<ReturnType<typeof formSchema>>;

/** Slumpat id, 32 tecken. randomUUID finns bara på https och localhost. */
const nyttId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

type Props = { artikel?: LagerArtikel; inventeringId?: string };

/**
 * Ny artikel, eller redigering om `artikel` skickas med. Med `inventeringId`
 * räknas en ny artikel direkt, och man kommer tillbaka till inventeringen.
 */
export default function LagerForm(props: Props) {
  // "Spara och nästa" ger ett helt nytt formulär. Med reset() trodde det att
  // något var osparat, och Ahlsell-sökningen blev kvar.
  const [nr, setNr] = useState(0);
  return <Formular key={nr} {...props} onNasta={() => setNr(nr + 1)} />;
}

function Formular({
  artikel,
  inventeringId,
  onNasta,
}: Props & { onNasta: () => void }) {
  const router = useRouter();
  const tillbaka = inventeringId
    ? `/mina-sidor/lager/inventering/${encodeURIComponent(inventeringId)}`
    : "/mina-sidor/lager";
  const raknas = inventeringId !== undefined && !artikel;
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  // Samma id varje gång formuläret skickas, se raknaNyArtikel
  const artikelId = useRef<string>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isDirty, submitCount },
  } = useForm<FormInput, unknown, FormData>({
    resolver: zodResolver(formSchema(raknas)),
    defaultValues: {
      benamning: artikel?.benamning ?? "",
      artikelnr: artikel?.artikelnr ?? "",
      enhet: artikel?.enhet ?? "",
      inkopspris: artikel ? artikel.inkopsprisOre / 100 : undefined,
      // Måste stå med när fältet visas: saknas det räknas formuläret som ändrat
      ...(raknas && { antal: undefined }),
    },
  });
  useScrollaTillForstaFel(formRef, submitCount);

  function onSubmit({ antal, ...data }: FormData) {
    startTransition(async () => {
      if (raknas) {
        const id = (artikelId.current ??= nyttId());
        const raknad = await anropaAction(() =>
          raknaNyArtikel(inventeringId, id, data, antal ?? NaN),
        );
        if (!raknad.ok) {
          toast.error(raknad.error);
          return;
        }
        toast.success(`${data.benamning} är sparad och räknad`);
        onNasta();
        window.scrollTo({ top: 0 });
        return;
      }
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
      router.push(tillbaka);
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
          {raknas && (
            <Field
              label="Räknat antal *"
              htmlFor="antal"
              icon={<ClipboardList className="h-3.5 w-3.5" />}
              error={errors.antal?.message}
            >
              <Input
                id="antal"
                {...decimalFalt}
                {...register("antal", tomtBlirInget)}
                placeholder="T.ex. 12 eller 7,5"
              />
            </Field>
          )}
        </div>
      </FormSection>

      <FormKnappar>
        <Button variant="outline" size="lg" asChild>
          <Link
            href={tillbaka}
            onClick={(e) => {
              if (isDirty && !window.confirm("Vill du lämna utan att spara?")) {
                e.preventDefault();
              }
            }}
          >
            {raknas ? "Tillbaka" : "Avbryt"}
          </Link>
        </Button>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending
            ? "Sparar..."
            : raknas
              ? "Spara och nästa"
              : "Spara artikel"}
        </Button>
      </FormKnappar>
    </form>
  );
}
