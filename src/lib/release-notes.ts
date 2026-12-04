import type { ModuleKey } from "./modules";

/**
 * NYHETERNA, en post per version (issue #6, tillagt 2026-10-10).
 *
 * Det kunden läser under Nyheter i panelen. Ligger i koden och inte i
 * databasen, av tre skäl:
 *
 * 1. **Texten granskas som koden.** Ett utkast skrivs i en egen PR före
 *    taggningen, och den som slår ihop PR:en har godkänt texten.
 * 2. **Den syns när versionen installeras, och inte förr.** Filen följer med
 *    imagen, och news.ts gömmer dessutom poster för versioner som är nyare än
 *    den som kör. Ingen knapp att komma ihåg att trycka på.
 * 3. **Ingen adminyta att bygga.** Plattformspanelen har driftmeddelanden;
 *    det här är något annat, och det behöver ingen egen redigering.
 *
 * SKRIVS FÖR EN VERKSTADSCHEF. Vad som går att göra nu, inte hur det byggts.
 * Tekniska ändringar som kunden inte märker står inte här alls. Samma
 * språkregler som resten av gränssnittet, se TONE-OF-VOICE.md: hela meningar
 * med punkt, inga tankstreck, inga utropstecken.
 *
 * NYAST ÖVERST. `tests/news.test.ts` fäller fel ordning, en version som står
 * två gånger och en version som inte är vX.Y.Z.
 *
 * En punkt som bara rör ett tillval bär modulens nyckel och visas bara för
 * kunder som har det. En release där ingen punkt återstår visas inte alls. En
 * post kan också vara bara en mening i `summary`, och visas då för alla.
 */

/** En punkt. Med `module` syns den bara för kunder med det tillvalet. */
export type NewsItem = string | { text: string; module: ModuleKey };

export interface Release {
  /** Taggen, t.ex. "v1.2.0". */
  version: string;
  /** Dagen versionen installeras i produktionen, "ÅÅÅÅ-MM-DD". */
  date: string;
  /** Rubrik, ett substantiv eller en kort fras. */
  title: string;
  /** En mening om versionen i stort. Valfri. */
  summary?: string;
  added?: NewsItem[];
  improved?: NewsItem[];
  fixed?: NewsItem[];
}

export const RELEASES: Release[] = [
  {
    version: "v1.3.0",
    date: "2026-12-04",
    title: "Ordrar och tidrapport",
    added: [
      "Avsluta ordrar i markeringsläget under Ordrar stänger de markerade ordrarna. Markeringen står kvar efter en utskrift eller nedladdning.",
      { text: "Tidrapport har de anställda i en lista bredvid rapporten. Tryck på ett namn för att byta person. Perioden står kvar.", module: "PAYROLL" },
    ],
    improved: [
      "Ordrarna står med det högsta numret först, öppna före stängda.",
      { text: "Koden till flexsaldot på stämplingsskärmen går att slå in med tangentbordet, som ordernumret.", module: "PAYROLL" },
      "Knapparna för efterkalkyl och underlag har samma färg.",
      { text: "Justera flexsaldo ser ut som en knapp.", module: "PAYROLL" },
    ],
  },
  {
    version: "v1.2.2",
    date: "2026-12-01",
    title: "Stämplingsskärmen",
    added: [
      "Varje stämplingsskärm kan visa alla anställda eller ett urval. Välj under Inställningar, Stämplingsskärmar, med knappen Anställda.",
      "Ordernumret går att slå in med tangentbordet på en stämplingsskärm med tangentbord. Backspace tar bort en siffra och Enter går vidare.",
      "Visa öppna ordrar har en bokstavsrad efter kundens namn när listan är lång. Ordrar utan kund står under Utan kund.",
      "Stämplingsskärmen visar en klocka med sekunder i sidhuvudet.",
    ],
    improved: [
      "Har stämplingsskärmen tappat anslutningen står det i ett gult band, med hur många stämplingar som väntar och när skärmen senast hade kontakt. Stämplingen fungerar som förut.",
    ],
    fixed: [
      "Lägg till jobb stämplar inte längre ut ett pågående jobb med samma arbetsmoment på en annan order. Båda jobben pågår.",
      "Rullgardinerna i filtren under Rapporter och Stämplingar hamnar inte längre bakom listan.",
    ],
  },
  {
    version: "v1.1.0",
    date: "2026-11-28",
    title: "Frånvaroorsaker och sparande",
    added: [
      {
        text: "En frånvaroorsak som aldrig använts går att ta bort under Inställningar, Frånvaroorsaker. En orsak med registrerad frånvaro avaktiveras som förut.",
        module: "PAYROLL",
      },
    ],
    fixed: [
      "Spara står inte längre kvar på Sparar… när ändringen redan är sparad.",
    ],
  },
  {
    version: "v1.0.0",
    date: "2026-11-27",
    title: "Tikkr i drift",
    summary:
      "Det här är den första versionen av Tikkr. Här står vad som ändras i varje ny version.",
  },
];
