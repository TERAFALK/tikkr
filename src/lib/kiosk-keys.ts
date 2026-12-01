/**
 * TANGENTBORDET PÅ STÄMPLINGSSKÄRMENS KNAPPSATS (tillagt 2026-12-01, kundens
 * begäran).
 *
 * En del kunder stämplar på en vanlig dator med tangentbord. Där ska numret gå
 * att slå in med siffertangenterna i stället för med musen på knapparna.
 *
 * Vilka tangenter som betyder vad avgörs här och ingen annanstans, och filen
 * har inga importer, så att den går att pröva utan webbläsare
 * (`tests/kiosk-keys.test.ts`).
 *
 * BARA DET SOM ÄR ENTYDIGT. Siffror, Backspace och Enter, och inget annat:
 *
 * - Ingen modifierare. Ctrl+1 och Alt+1 är webbläsarens och Windows egna.
 * - Inget upprepat tryck för siffror. En tangent som hålls ned ska inte bli
 *   "1111111"; Backspace får upprepas, som i ett textfält.
 * - Sifferblocket räknas på tangentens plats (`code`), så att det fungerar
 *   även när Num Lock är av.
 *
 * Stämplingsskärmarna vi säljer kör Fully Kiosk på en pekskärm utan
 * tangentbord. Där kommer inga sådana tryck alls, och skärmens egna knappar
 * (ljud, tillbaka) ger tangenter som inte står här.
 */

/** Det ett tangenttryck gör på knappsatsen, eller null för ingenting. */
export type PadKey =
  | { type: "digit"; digit: string }
  | { type: "back" }
  | { type: "confirm" };

/** Det som behövs ur ett KeyboardEvent. */
export interface PadKeyEvent {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
}

export function padKeyOf(event: PadKeyEvent): PadKey | null {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) {
    return null;
  }

  const numpad = /^Numpad([0-9])$/.exec(event.code ?? "");
  const digit = /^[0-9]$/.test(event.key) ? event.key : numpad?.[1];
  if (digit !== undefined) {
    return event.repeat ? null : { type: "digit", digit };
  }

  if (event.key === "Backspace") return { type: "back" };
  if (event.key === "Enter" && !event.repeat) return { type: "confirm" };

  return null;
}
