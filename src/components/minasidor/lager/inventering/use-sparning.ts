"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { anropaAction, NATVERKSFEL } from "@/lib/anropa-action";
import { sparaAntal } from "@/lib/inventering-actions";

// Sparar det räknade efter hand. I förrådet kan täckningen brytas, så varje
// antal läggs i localStorage innan det skickas och tas bort först när servern
// har svarat. Det som inte gått fram skickas igen när nätet är tillbaka, med
// jämna mellanrum, och när sidan öppnas nästa gång.

const FORSOK_IGEN_MS = 20_000;

type Antal = number | null;
type Osparade = Record<string, Antal>;

export type LokaltAntal = {
  antal: Antal;
  status: "sparar" | "sparat" | "fel";
  /** Serverns skäl, t.ex. att inventeringen är avslutad. Saknas vid nätfel. */
  skal?: string;
};

const nyckel = (inventeringId: string) => `inventering-${inventeringId}`;

function lasOsparade(inventeringId: string): Osparade {
  try {
    const text = localStorage.getItem(nyckel(inventeringId));
    return text ? (JSON.parse(text) as Osparade) : {};
  } catch {
    // Privat läge eller trasigt innehåll – då finns bara det på skärmen
    return {};
  }
}

function andraOsparade(inventeringId: string, andra: (o: Osparade) => void) {
  try {
    const osparade = lasOsparade(inventeringId);
    andra(osparade);
    if (Object.keys(osparade).length === 0) glomOsparade(inventeringId);
    else localStorage.setItem(nyckel(inventeringId), JSON.stringify(osparade));
  } catch {
    // Se ovan
  }
}

/** När inventeringen tas bort finns det inget att skicka till. */
export function glomOsparade(inventeringId: string) {
  try {
    localStorage.removeItem(nyckel(inventeringId));
  } catch {
    // Se ovan
  }
}

export function useSparning(inventeringId: string, artikelIds: string[]) {
  const [lokala, setLokala] = useState<Record<string, LokaltAntal>>({});
  // Senaste försöket per artikel: svaret på ett äldre får inte skriva över
  const forsok = useRef<Record<string, number>>({});
  const pagar = useRef(new Set<string>());

  async function spara(artikelId: string, antal: Antal) {
    const nr = (forsok.current[artikelId] ?? 0) + 1;
    forsok.current[artikelId] = nr;
    pagar.current.add(artikelId);
    andraOsparade(inventeringId, (o) => {
      o[artikelId] = antal;
    });
    setLokala((l) => ({ ...l, [artikelId]: { antal, status: "sparar" } }));

    const result = await anropaAction(() =>
      sparaAntal(inventeringId, artikelId, antal),
    );
    if (forsok.current[artikelId] !== nr) return;
    pagar.current.delete(artikelId);
    if (result.ok) {
      andraOsparade(inventeringId, (o) => {
        delete o[artikelId];
      });
    }
    const skal =
      result.ok || result.error === NATVERKSFEL ? undefined : result.error;
    setLokala((l) => ({
      ...l,
      [artikelId]: { antal, status: result.ok ? "sparat" : "fel", skal },
    }));
  }

  function forsokIgen() {
    const finns = new Set(artikelIds);
    for (const [id, antal] of Object.entries(lasOsparade(inventeringId))) {
      if (finns.has(id) && !pagar.current.has(id)) void spara(id, antal);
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

  /** Släpper det som är sparat, så att serverns värden visas i stället. */
  function glomSparade() {
    setLokala((l) =>
      Object.fromEntries(
        Object.entries(l).filter(([, v]) => v.status !== "sparat"),
      ),
    );
  }

  return { lokala, spara, forsokIgen, glomSparade };
}
