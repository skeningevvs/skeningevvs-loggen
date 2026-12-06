---
name: granska-kritiskt
description: 'Steg 6 i arbetsflödet: granska en ändring kritiskt på fyra axlar: A belopp och fakturor (moms, ROT, öresutjämning, fakturanummer, ögonblicksbild), B säkerhet (server actions, ägarskap, UploadThing, personnummer), C UI/UX och text (mobil, utskrift, PDF, svenska), D befintlig data och databas (riktiga fakturor, migreringar, testdata). Graderar fynd P0–P3 och prövar varje fynd innan rättning. Use after /granska-mot-planen, or when the user asks to review critically. Triggers on "granska kritiskt", "kritisk granskning", "red team", "är det här rätt", "/granska-kritiskt". Not a general bug hunt: that is /code-review.'
---

# Granska kritiskt

`/granska-mot-planen` frågar "gjorde vi det vi sa?". Det här steget frågar "är det vi sa
**rätt**, för rörmokaren, för kunden som får fakturan och för bokföringen?". En plan kan
vara uppfylld och fakturan ändå fel.

## 1. Vad granskas

Jobbet sker på `main` och användaren committar själv. Diffen är därför:

- argumentet om det finns (`HEAD~3`, en commit, `#12`: commits med `#12` i meddelandet),
- annars det som inte är committat: `git status --short` och `git diff HEAD`. Nya filer
  syns inte i `git diff`, läs dem direkt.

Läs planfilen om det finns en. Kör bara de axlar diffen rör:

| Axel                                 | Rörs när diffen har …                                                                                                                                |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Belopp, fakturor och lager**    | `job-schema.ts` (beräkningar), `faktura.ts`, `offert.ts`, `utfardaFaktura`/`krediteraFaktura`, `statistik.ts`, `lager.ts`, `faktura/`, `offert/`, `lager/`, export, satser |
| **B. Säkerhet**                      | `job-actions.ts`, `offert-actions.ts`, `server-hjalp.ts`, `auth.ts`, `proxy.ts`, `api/`, `uploadthing.ts`, `next.config.ts`, `env.ts`                |
| **C. UI/UX och text**                | `.tsx`, `globals.css`, `nav-items.ts`, texter, utskriftsvyer, `faktura-pdf.tsx`                                                                      |
| **D. Befintlig data och databas**    | `prisma/schema.prisma`, migreringar, `scripts/testdata.mjs`, `jobb-db.ts`, `queries.ts`, något som sparas eller läses från sparad data                |

## 2. Axlarna, vad som granskas och mot vad

**A. Belopp, fakturor och lager, mot `AGENTS.md` § Domänregler**

- Räkna ett exempel för hand med tal (en artikel 1 249,50 kr × 3, 2,5 timmar, en resa, ROT
  för privatperson, samma jobb med fast pris och med omvänd byggmoms) och jämför med vad
  koden ger. Skriv ett test om det saknas, med handräknade siffror.
- Alla belopp räknas i `job-schema.ts`. Inget `pris * antal`, ingen moms- eller ROT-sats
  skriven för hand, ingen beräkning i en komponent. Avrundning till ören där beloppet
  räknas fram; att betala till hela kronor med öresutjämning.
- ROT bara på arbete som står på fakturan, bara för privatperson, inte vid omvänd
  byggmoms. Fast pris och `fastPrisArbete` tappas inte bort vid redigering.
- Fakturanummer delas bara ut i `utfardaFaktura`, i transaktion med `FOR UPDATE`. Aldrig
  "läs, räkna +1, skriv". En läsning delar aldrig ut ett nummer.
- Utfärdad faktura ändras aldrig: utskrift och PDF läser `faktura.innehall`, inte jobbet.
  `FakturaData` får bara nya fält, aldrig ändrad form.
- Statistik på utfärdade fakturor (sparade ören), kreditfakturor drar av.
- **Lager och inventering** (korten #52–#56; reglerna i `AGENTS.md` när de finns där,
  annars korten):
  - Saldot är summan av händelser (`LagerHandelse`), aldrig en siffra som skrivs över.
    Inventering sparar skillnaden mot saldot som en händelse av typen `inventering`.
  - Räkna ett exempel för hand: 50 m rör in, 12,5 m på ett jobb, inventering räknar 36 m
    → en händelse på −1,5 m, saldo 36 m. Ändra jobbet och ta bort det: saldot följer med.
  - Händelser från ett jobb byts ut i samma transaktion som jobbet sparas (idempotent),
    också via `skapaJobbFranOffert`. Offerter reserverar inget.
  - Lagret påverkar aldrig fakturabelopp, `beräknaFaktura` eller sparade fakturor.
  - Lagervärde = Σ saldo × inköpspris (i ören), räknat i `lib/lager.ts` med test.
    Schablonsatsen som konstant, aldrig "97" i en vy.
  - Ingen främmande nyckel till `AhlsellArtikel` (prislistan byts ut vid varje import).

**B. Säkerhet, mot `AGENTS.md` § Domänregler (server actions, UploadThing)**

- Varje action: inloggning först (`requireCompany` m.fl.), zod på servern,
  `companyId`-kontroll för **varje** id från klienten (även `customerId`, underrader och
  `lagerArtikelId`),
  `{ ok: false, error }` på svenska, `medFelhantering`. Inget `err.message` till klienten.
- Klienten anropar actions via `anropaAction`.
- UploadThing: nycklar godtas bara om de finns i `uppladdning` för företaget; filer
  raderas först efter att databasen sparats; aldrig "allt som inte används".
- Spärren för ett enda konto i `lib/auth.ts` är orörd.
- Personnummer visas och sparas bara när ROT gäller.
- Nya miljövariabler i `env.ts` och `.env.example`. Inga hemligheter i `NEXT_PUBLIC_`.
  CSP i `next.config.ts` släpper inte in fler domäner än nödvändigt.
- Osäker på ett API (better-auth, Prisma, Next, UploadThing)? Slå upp i dokumentationen.

**C. UI/UX och text, mot `AGENTS.md` § Struktur**

- Nya sidor använder `Sida`/`SidHuvud` ur `sida.tsx`; statusar `Chip`/`filterChipKlass`;
  inga `dark:`-klasser; inga egna färgklasser där en statusfärg finns.
- shadcn-komponenter läggs till med `npx shadcn add`, inte för hand.
- Decimaler med `decimalFalt` och `tomtBlir…`, inte `type="number"`.
- Kundnamn via `kundensNamn()`.
- Mobil först: tryckytor, 320 px utan sidscroll, bottenmenyn högst fem knappar.
- Utskrift och PDF ritar bara upp `FakturaData`/`OffertData`; sidbrytning på A4.
- Texter: svenska, korta, säger vad användaren gör nu. Inga tankstreck mitt i meningar.
- Skärmbilderna från `/granska-i-appen` är underlaget: titta på dem igen med de här
  frågorna.

**D. Befintlig data och databas, mot `AGENTS.md` § Databas**

- Utgå från att databasen har riktiga kunder och fakturor. Öppna ett jobb och en faktura
  som sparades **före** ändringen. Visas de likadant?
- Migreringen: raderar, döper om eller ändrar den något? Nya kolumner nullable eller med
  default? Säg till användaren om data kan försvinna. `migrate reset` aldrig utan
  uttryckligt ja.
- Utfärdade fakturanummer ändras eller återanvänds aldrig; unika index på
  `[companyId, fakturanummer]` står kvar.
- Schemat ändrat → `scripts/testdata.mjs` ändrad i samma diff, och `npm run testdata` kört.
- Vem mer läser samma fält? Sök efter fältnamnet i `src/` (sidor, queries, export,
  statistik, PDF).

## 3. Underagenter, bara när diffen är stor

Är diffen stor (många filer, flera axlar) kan en underagent (`general-purpose`) ta en
axel. Högst tre samtidigt. Ge den bara: diffkommandot, planfilens sökväg, axelns frågor
ovan och raden "Granska bara, ändra inga filer, starta inga skills eller agenter."
Aldrig din egen sammanfattning av arbetet: poängen är en läsare som inte skrev koden.

## 4. Gradera, och pröva varje fynd

- **P0** fel belopp, moms eller ROT på en faktura, ett fakturanummer som kan dubbleras
  eller ändras, en utfärdad faktura som ändras, förlorad data, ägarskapskontroll saknas,
  fel saldo eller lagervärde
- **P1** något som inte går att göra, en sparning som inte syns efter omladdning, ett fält
  som tappas vid redigering, en faktura som kan utfärdas trots att `fakturaFel` borde stoppa
- **P2** synligt fel som användaren märker (text, etikett, layout på telefon, utskrift)
- **P3** kantfall, kosmetik, förbättring

Ett fynd är **bekräftat** först när du reproducerat det och hittat varför. Avvisar du ett
fynd: säg mekanismen som gör att det fungerar, inte bara att det fungerade där du tittade.
Behövs ett beslut som bara användaren kan ta: lägg det under "Frågor".

## Ut

```
## Granska kritiskt, <axlarna som kördes>
P0/P1/P2/P3 per fynd: vad · var (fil:rad eller skärmbild) · regel (AGENTS.md §) · bekräftat ja/nej
Avvisade: <fynd>, <varför det inte håller>
Frågor: <beslut som behövs från användaren>
Inte granskat: <axel>, <varför>
```

Rätta bekräftade P0 till P2. P0 och P1 får ett test som faller före rättningen när det är
ren logik, P2 bara om samma fel kommit tillbaka. Sedan steg 6 i `/arbetsflode`.

Ett fel som är värt ett test blir ett test, inte en rad här. Den här skillen ska vara
lika kort om ett år.
