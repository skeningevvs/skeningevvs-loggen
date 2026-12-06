---
name: kanban
description: 'Visa och uppdatera kanban-tavlan för Skeninge VVS Loggen (GitHub Project 23, issues i skeningevvs/skeningevvs-loggen): vad som pågår, vad som är nästa kort, flytta kort mellan Backlog/Later/In progress/Done och skapa nya kort. Use when the user writes /kanban, "vad ska jag göra nu", "nästa kort", "uppdatera kanban", "flytta kortet", "skapa ett kort" or asks about the board/project.'
---

# /kanban – tavlan för Skeninge VVS Loggen

ID:n, kommandon och regler står i `AGENTS.md` § Kanban. Läs den delen först.

## Användning

| Användaren skriver       | Gör                                                                          |
| ------------------------ | ---------------------------------------------------------------------------- |
| `/kanban`                | Visa tavlan (se nedan).                                                      |
| `/kanban nästa`          | Föreslå nästa kort att jobba på, med motivering.                             |
| `/kanban börja <sökord>` | Flytta kortet till _In progress_, läs det och sammanfatta vad som ska göras. |
| `/kanban klar <sökord>`  | Flytta kortet till _Done_ och kontrollera att issuen är stängd.              |
| `/kanban nytt <titel>`   | Skapa en issue, lägg den i Backlog och sätt Priority och Size.               |
| `/kanban städa`          | Jämför _In progress_ med koden och föreslå vad som kan flyttas.              |

`<sökord>` är ett issuenummer (`12`, `#12`) eller matchas mot titeln (skiftlägesokänsligt).
Matchar flera kort – fråga vilket.

## Visa tavlan

1. Hämta alla kort: `gh project item-list 23 --owner knixan --format json --limit 200`.
2. Visa kort och tydligt, i den här ordningen:
   - **In progress** – alla kort.
   - **Backlog** – grupperat per Priority (P0, P1, P2, utan), med Size och titel.
   - **Later** – bara titlarna.
   - **Done** – bara antal.
3. Avsluta med ett förslag på nästa kort (se nedan) – en mening.

## Föreslå nästa kort

- Avsluta det som pågår först.
- P0 (trasigt, fel belopp, säkerhet) går före allt annat, sedan P1, sedan P2.
- Kort som hör ihop i en följd (t.ex. "Lager steg 1" → "steg 2" …) tas i ordning. Ett
  kort vars grund inte finns än får vänta.
- Föredra kort som är små nog för en session. Är ett kort stort – föreslå att dela upp
  det i flera kort.

## Ändra kort

- Flytta inte kort, skapa inte kort och stäng inte issues utan att användaren bett om det
  eller att det ingår i uppgiften.
- Visa vad du tänker ändra innan du ändrar fler än ett kort i taget.
- Korten är issues: `id` (`PVTI_…`) används för fälten, `content.number` för
  `gh issue view/edit/comment -R skeningevvs/skeningevvs-loggen`.
- Ett kort i listan som fortfarande är `DraftIssue` (inte gjort om till issue) – säg till
  användaren i stället för att ändra det.
- Skriv långa bodies och kommentarer i en fil i scratchpad och använd `--body-file`.
- Ger `item-add` "Content already exists": hämta item-id ur `item-list` och sätt fälten
  ändå.
- Bekräfta efteråt med en rad per kort: `#12 Titel: Backlog → In progress`.
