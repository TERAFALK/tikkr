import { describe, expect, it } from "vitest";
import { padKeyOf } from "@/lib/kiosk-keys";

/**
 * Tangentbordet på stämplingsskärmens knappsats (2026-12-01). Siffror,
 * Backspace och Enter gör det knapparna gör, och ingenting annat rör den.
 */
describe("tangentbordet på knappsatsen", () => {
  it("siffertangenterna ger siffran", () => {
    for (const digit of "0123456789") {
      expect(padKeyOf({ key: digit, code: `Digit${digit}` })).toEqual({
        type: "digit",
        digit,
      });
    }
  });

  it("sifferblocket ger siffran, också med Num Lock av", () => {
    expect(padKeyOf({ key: "7", code: "Numpad7" })).toEqual({
      type: "digit",
      digit: "7",
    });
    expect(padKeyOf({ key: "Home", code: "Numpad7" })).toEqual({
      type: "digit",
      digit: "7",
    });
  });

  it("Backspace tar bort, Enter bekräftar, också på sifferblocket", () => {
    expect(padKeyOf({ key: "Backspace" })).toEqual({ type: "back" });
    expect(padKeyOf({ key: "Enter", code: "Enter" })).toEqual({ type: "confirm" });
    expect(padKeyOf({ key: "Enter", code: "NumpadEnter" })).toEqual({
      type: "confirm",
    });
  });

  it("en nedhållen siffra blir en siffra, och Enter bekräftar en gång", () => {
    expect(padKeyOf({ key: "1", repeat: true })).toBeNull();
    expect(padKeyOf({ key: "Enter", repeat: true })).toBeNull();
    // Backspace får upprepas, som i ett textfält.
    expect(padKeyOf({ key: "Backspace", repeat: true })).toEqual({ type: "back" });
  });

  it("med Ctrl, Alt eller Windowstangenten händer ingenting", () => {
    expect(padKeyOf({ key: "1", ctrlKey: true })).toBeNull();
    expect(padKeyOf({ key: "1", altKey: true })).toBeNull();
    expect(padKeyOf({ key: "1", metaKey: true })).toBeNull();
    expect(padKeyOf({ key: "Backspace", ctrlKey: true })).toBeNull();
  });

  it("bokstäver, piltangenter och Escape rör inte knappsatsen", () => {
    for (const key of ["a", "Escape", "ArrowDown", "Tab", " ", "F5", "Delete", "+"]) {
      expect(padKeyOf({ key })).toBeNull();
    }
  });

  it("pekskärmens egna knappar och Androids tangenter rör den inte", () => {
    // Fully Kiosk på stämplingsskärmen: ljud, tillbaka och tangentbordets
    // okända tryck.
    for (const key of [
      "AudioVolumeUp",
      "AudioVolumeDown",
      "GoBack",
      "BrowserBack",
      "Unidentified",
      "Process",
    ]) {
      expect(padKeyOf({ key })).toBeNull();
    }
    expect(padKeyOf({ key: "1", isComposing: true })).toBeNull();
  });
});
