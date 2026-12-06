---
name: quiz
description: 'Kort quiz för att repetera det som byggts i repot: 5 frågor från lärloggen (.claude/larande/logg.md), med fokus på frågor som besvarats fel eller inte testats på länge, blandat med vanliga intervjufrågor inom samma ämnen. Use when the user writes /quiz, "quiza mig", "förhör mig", "repetera" or asks to practice.'
---

# /quiz – repetera det du byggt

Användaren är en utvecklare som vill fräscha upp och fördjupa sina kunskaper i
TypeScript, React, Next.js, better-auth, Prisma, PostgreSQL, säkerhet och arkitektur.
Frågorna ska utgå från **den här kodbasen** (fakturor, moms, ROT, server actions) så att
de har ett sammanhang.

## Gör så här

1. **Läs** `.claude/larande/logg.md`. Det är en tabell: `Datum | Ämne | Fråga | Status`.
   Finns den inte: skapa den med samma rubrikrad och ta frågor från koden i stället.
2. **Välj 5 frågor**, i den här ordningen:
   - först sådana med status `fel` eller `delvis`,
   - sedan `ny`,
   - sedan de äldsta `rätt` (repetition med mellanrum).

   Blanda ämnen. Minst en ska vara en **intervjufråga** (allmän, som man får på en
   anställningsintervju) och minst en ska handla om **kod i repot** – visa då filen och
   raden. Skriver användaren ett ämne (`/quiz prisma`) – ta bara det ämnet.

3. **Ställ en fråga i taget.** Avslöja aldrig svaret innan användaren har svarat.
   Säger användaren "vet inte": ge en ledtråd först, svaret först efter andra försöket.
4. **Rätta kort:** rätt/delvis/fel, det viktigaste i ett riktigt svar (2–4 meningar),
   och gärna en följdfråga om svaret var bra ("och om …?").
5. **Uppdatera loggen** efter varje svar: skriv status och datum i Status-kolumnen, t.ex.
   `delvis 2026-12-06 (kort anteckning om vad som saknades)`. Nya frågor du hittat på
   läggs till som nya rader med status `ny`. Kodreferenser i loggen kan vara inaktuella:
   kontrollera att filen och raden finns innan du visar dem.
6. **Avsluta** med en rad: hur många rätt, och vilket ämne som är värt att repetera.

## Ton

Vänlig och rak, som en kollega – inte en lärare. Svenska. Korta frågor. Inga
fällfrågor. Nivån anpassas: svarar användaren lätt rätt – gå djupare
(varför, avvägningar, alternativ); svarar fel – enklare och mer konkret.
