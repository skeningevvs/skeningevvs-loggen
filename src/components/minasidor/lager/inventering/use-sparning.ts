"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { anropaAction, NATVERKSFEL } from "@/lib/anropa-action";
import type { RakneRad } from "@/lib/inventering";
import { sparaAntal } from "@/lib/inventering-actions";

// Sparar det räknade efter hand. I förrådet kan täckningen brytas, så varje
// antal läggs undan på enheten innan det skickas och tas bort först när servern
// har svarat. Det som inte gått fram skickas igen när nätet är tillbaka, med
// jämna mellanrum, och när sidan öppnas nästa gång.

const FORSOK_IGEN_MS = 20_000;

type Antal = number | null;

/**
 * Ett antal som inte har bekräftats av servern. `kanda` är de värden som kan
 * stå på servern utan att någon annan har räknat om artikeln.
 */
type Osparat = { antal: Antal; kanda: Antal[] };
type Osparade = Record<string, Osparat>;

export type LokaltAntal = {
  antal: Antal;
  /** "krock" = artikeln är omräknad på en annan enhet, användaren får välja */
  status: "sparar" | "sparat" | "fel" | "krock";
  /** Serverns skäl, t.ex. att inventeringen är avslutad. Saknas vid nätfel. */
  skal?: string;
  /** Antalet på den andra enheten, vid en krock */
  annat?: Antal;
};

// Också i minnet: localStorage kan vara avstängt eller fullt. Det här finns
// kvar när man byter sida i appen, localStorage även när den laddas om.
const minne = new Map<string, Osparade>();

const nyckel = (inventeringId: string) => `inventering-${inventeringId}`;

function lasLagrade(inventeringId: string): Osparade {
  try {
    const text = localStorage.getItem(nyckel(inventeringId));
    return text ? (JSON.parse(text) as Osparade) : {};
  } catch {
    // Avstängt eller trasigt innehåll – då finns bara det i minnet
    return {};
  }
}

const lasOsparade = (inventeringId: string): Osparade => ({
  ...lasLagrade(inventeringId),
  ...minne.get(inventeringId),
});

/** Lägger undan ett antal, eller tar bort det (null) när det är sparat. */
function laggUndan(
  inventeringId: string,
  artikelId: string,
  osparat: Osparat | null,
) {
  const andra = (o: Osparade) => {
    const ny = { ...o };
    if (osparat) ny[artikelId] = osparat;
    else delete ny[artikelId];
    return ny;
  };
  minne.set(inventeringId, andra(minne.get(inventeringId) ?? {}));
  try {
    const lagrade = andra(lasLagrade(inventeringId));
    if (Object.keys(lagrade).length === 0)
      localStorage.removeItem(nyckel(inventeringId));
    else localStorage.setItem(nyckel(inventeringId), JSON.stringify(lagrade));
  } catch {
    // Se ovan
  }
}

/** När inventeringen är avslutad eller borttagen finns inget att skicka. */
export function glomOsparade(inventeringId: string) {
  minne.delete(inventeringId);
  try {
    localStorage.removeItem(nyckel(inventeringId));
  } catch {
    // Se ovan
  }
}

/** `artiklar` är serverns, så som de ser ut när sidan senast ritades. */
export function useSparning(inventeringId: string, artiklar: RakneRad[]) {
  const [alla, setAlla] = useState<Record<string, LokaltAntal>>({});
  const pagar = useRef(new Set<string>());

  // Har servern skickat en ny lista visas dess antal i stället för det som är
  // sparat härifrån. Annars syns aldrig det som räknats om på en annan enhet.
  const [sedda, setSedda] = useState(artiklar);
  if (sedda !== artiklar) {
    setSedda(artiklar);
    setAlla((l) =>
      Object.fromEntries(
        Object.entries(l).filter(([, v]) => v.status !== "sparat"),
      ),
    );
  }

  // Bara artiklar som är kvar i listan: en som tagits bort på en annan enhet
  // går varken att spara eller att rätta, och ska inte stoppa avslutet
  const finns = new Set(artiklar.map((a) => a.artikelId));
  const lokala: Record<string, LokaltAntal | undefined> = Object.fromEntries(
    Object.entries(alla).filter(([id]) => finns.has(id)),
  );

  const visa = (artikelId: string, lokalt: LokaltAntal | null) =>
    setAlla((l) => {
      const ny = { ...l };
      if (lokalt) ny[artikelId] = lokalt;
      else delete ny[artikelId];
      return ny;
    });

  /** Skickar det som ligger undanlagt för artikeln, ett anrop i taget. */
  async function skicka(artikelId: string) {
    if (pagar.current.has(artikelId)) return;
    pagar.current.add(artikelId);
    let osparat = lasOsparade(inventeringId)[artikelId];
    while (osparat) {
      const { antal, kanda } = osparat;
      visa(artikelId, { antal, status: "sparar" });
      const result = await anropaAction(() =>
        sparaAntal(inventeringId, artikelId, antal, kanda),
      );

      // Skrevs ett nytt antal under tiden är det det som ska skickas. Ta aldrig
      // bort det bara för att ett äldre gick fram.
      const nu = lasOsparade(inventeringId)[artikelId];
      if (nu && nu.antal !== antal) {
        osparat = nu;
        continue;
      }

      if (!result.ok) {
        const skal = result.error === NATVERKSFEL ? undefined : result.error;
        visa(artikelId, { antal, status: "fel", skal });
      } else if (result.data.krock) {
        const annat = result.data.krock.antal;
        visa(artikelId, { antal, status: "krock", annat });
      } else {
        laggUndan(inventeringId, artikelId, null);
        visa(artikelId, { antal, status: "sparat" });
      }
      break;
    }
    pagar.current.delete(artikelId);
  }

  function spara(artikelId: string, antal: Antal) {
    const tidigare = lasOsparade(inventeringId)[artikelId];
    const visat = alla[artikelId];
    const paServern = artiklar.find((a) => a.artikelId === artikelId)?.antal;
    const kanda = new Set<Antal>([
      ...(tidigare ? [...tidigare.kanda, tidigare.antal] : []),
      ...(visat ? [visat.antal] : []),
      // Står det på skärmen, eller i valet vid en krock, är det känt
      ...(visat?.annat !== undefined ? [visat.annat] : []),
      paServern ?? null,
    ]);
    laggUndan(inventeringId, artikelId, {
      antal,
      kanda: [...kanda].slice(-20),
    });
    visa(artikelId, { antal, status: "sparar" });
    void skicka(artikelId);
  }

  /** Vid en krock: behåll det som räknats på den andra enheten. */
  function anvandAndra(artikelId: string) {
    laggUndan(inventeringId, artikelId, null);
    visa(artikelId, null);
  }

  function forsokIgen() {
    for (const id of Object.keys(lasOsparade(inventeringId))) {
      // En krock väntar på användarens val
      if (finns.has(id) && alla[id]?.status !== "krock") void skicka(id);
    }
  }

  const vidNyttForsok = useEffectEvent(forsokIgen);
  useEffect(() => {
    const prova = () => vidNyttForsok();
    const forsta = setTimeout(prova, 0);
    const timer = setInterval(prova, FORSOK_IGEN_MS);
    window.addEventListener("online", prova);
    return () => {
      clearTimeout(forsta);
      clearInterval(timer);
      window.removeEventListener("online", prova);
    };
  }, []);

  return { lokala, spara, anvandAndra, forsokIgen };
}
