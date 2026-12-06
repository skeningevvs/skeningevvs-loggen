---
name: granska-i-appen
description: 'Steg 4 i arbetsflödet: prova en ändring i den riktiga appen. Starta npm run dev, logga in med det enda kontot, klicka flödet som rörmokaren, ta och ÖPPNA skärmbilder av varje läge (telefon/dator, 320 px, utskriftsvyn), läs konsolen och jämför det som syns med det som sparats. Use after building and before /granska-mot-planen, and again after fixes that show in the UI. Triggers on "prova i appen", "testa hur det blev", "ta skärmbilder", "visuell QA", "granska i UI", "/granska-i-appen".'
---

# Granska i appen

Vitest räknar ingen layout och klickar inte som en användare. Ett grönt test på vad som
**räknades** säger inget om vad som **syns** på fakturan. Det här steget fångar det.

## 1. Starta

- Kolla först om en dev-server redan går (`http://localhost:3000`). Next tillåter en
  dev-server per mapp; en andra `npm run dev` stannar och visar adressen till den som går.
- Annars: `npm run dev` med `run_in_background`. Första sidan kompileras kallt, ladda den
  en gång innan du mäter.
- Öppna `http://localhost:3000`, inte `127.0.0.1`: kakorna och `BETTER_AUTH_URL` gäller
  värdnamnet.
- Databasen är Neon. Kör aldrig `prisma migrate reset` eller raderar data för att få fram
  ett läge. Behövs data: `npm run testdata` (jobb och kunder med id `testdata-…`), skapa
  den via appen eller fråga.

## 2. Kom in

- Allt utom `/logga-in` och `/registrera` ligger under `/mina-sidor` och kräver inloggning.
- **Registrera aldrig ett konto.** Appen tillåter bara ett konto, för alltid
  (`databaseHooks` i `lib/auth.ts`). Be användaren om inloggningen första gången. Skriv
  aldrig lösenordet i repot, i en skärmbild eller i chatten igen.
- Går det inte att logga in: säg det, och granska det som går att nå. Skriv vilka lägen
  du inte kunde se.

## 3. Det här får du inte klicka på utan att fråga

- **"Utfärda faktura"** delar ut ett fakturanummer som aldrig kan återanvändas och sparar
  en faktura som aldrig kan ändras. Granska förhandsgranskningen. Behövs en utfärdad
  faktura: fråga först, och använd ett testdata-jobb.
- **"Kreditera"** skapar en kreditfaktura med eget nummer. Samma sak.
- **Ta bort** kund, jobb eller offert som inte är testdata.
- **Inställningar** för nästa faktura- eller offertnummer.
- Uppladdning till UploadThing går, men ta bort den osparade bilden efteråt.

## 4. Verktyg och skärmbilder

- Använd skillen `browser-automation` (huvudlös webbläsare: konsol, nätverk, DOM,
  skärmbild). Har användaren Claude i Chrome eller den inbyggda webbläsaren går de också.
- Lägg egna skript och skärmbilder i scratchpad-mappen, aldrig i repot.
- **Gissa inte en etikett, slå upp den** i komponenten under `src/components/minasidor/`.
- Appen har bara ljust läge. Statusfärgerna kommer från `globals.css` (`ok`, `info`,
  `varning`, `destructive`).

## 5. Vad du provar, som rörmokaren, inte som koden

Gå flödet från början med riktiga klick:

- **Varje läge:** tomt, fyllt, laddning, fel. Telefon (390 px) och dator. Smalaste
  skärmen (320 px): mät `document.documentElement.scrollWidth > clientWidth`.
- **Mobil först:** appen används i bilen och på bygget. Stora tryckytor, bottenmenyn
  täcker inget, tangentbordet döljer inte knappen "Spara". Decimaler går att skriva med
  komma.
- **Beloppen:** räkna ett exempel för hand (två artiklar, en timme, en resa, ROT) och
  jämför med förhandsgranskningen. Samma siffror i jobbet, på fakturasidan, i
  utskriftsvyn (`/skriv-ut`) och i PDF:en.
- **Det sparade mot det synliga:** spara, ladda om sidan, öppna igen. Står samma sak kvar
  (fast pris, `fastPrisArbete`, ROT, rader i rätt ordning)?
- **Ångra:** gå det att ta bort en rad, byta tillbaka, bocka ur? Prova båda håll.
- **Det som hänger ihop:** byt kund från privat till företag, slå på omvänd byggmoms, gör
  om en offert till jobb. Följer moms, ROT och fakturaraderna med?
- **Lager och inventering:** räkna i inventeringsläget med en hand (stora +/−, meter med
  komma), spara, ladda om: står saldot rätt? Lägg en lagerartikel på ett jobb, ändra
  antalet, ta bort raden och sedan jobbet: följer saldot med varje gång, och är
  fakturabeloppet oförändrat? Artiklar under minsta antal syns markerade.
- **Utskrift:** `/skriv-ut`-sidorna visas utan meny. Titta på förhandsgranskningen för
  utskrift (A4): sidbrytningar, inget som klipps.
- **Behörighet:** öppna sidan utloggad. Den ska skicka till `/logga-in`, också via
  direktlänk.
- **Texter:** svenska, inga tekniska fel ("Something went wrong", Prisma-fel), satser från
  `MOMS_PROCENT`/`ROT_PROCENT`, personnummer bara där ROT gäller.
- **Konsolen:** läs `console` och `pageerror` under hela körningen. Nya varningar räknas
  (hydrering, nycklar, bilder, CSP).
- **Tillgänglighet** vid nytt UI: kontrast, etiketter på knappar med bara ikon, fokus
  synligt med tangentbordet.

## 6. Öppna bilderna

Ta en skärmbild efter varje steg och **öppna den**. En bild som aldrig öppnats är ingen
granskning. Leta efter tomma rutor, belopp som bryts över två rader, saker som sticker ut,
låg kontrast, kolumner som inte linjerar på fakturan.

## Ut

- Skärmbilderna visade i chatten (Markdown-bild med full sökväg).
- En kort lista: **vad jag såg** · **vad som var fel** · **vad jag inte kunde prova** (och
  varför, t.ex. PDF, utfärdad faktura, uppladdning).
- **Prova själv**, högst sex rader, så att användaren ser det med egna ögon:

  ```
  Prova själv
  • Öppna http://localhost:3000/mina-sidor/jobb på telefonen eller i smalt fönster
  • Öppna ett testjobb med ROT och gå till Faktura
  • Rätt: <exakt vad som ska synas, t.ex. ROT-avdrag −1 875 kr, att betala 6 250 kr>
  • Ladda om sidan, siffrorna ska stå kvar
  ```

- Fel du hittar rättas och provas om innan nästa steg. Steget är klart först när
  användaren sagt att det ser rätt ut.
