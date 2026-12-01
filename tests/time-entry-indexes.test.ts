import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * INDEXEN SOM BÄR STÄMPLINGSSKÄRMARNA.
 *
 * Varje skärm frågar var femte sekund vad som pågår i företaget
 * (api/kiosk/state): stämplingarna utan utstämpling. Utan ett index som
 * börjar på företaget och utstämplingen läser Postgres företagets alla
 * stämplingar för att hitta de få öppna, och frågan blir långsammare för
 * varje vecka kunden använt systemet. Felet syns inte i några tester mot en
 * liten databas, bara i produktionen efter ett år, och därför spikas indexet
 * här.
 *
 * Läser källtext, behöver ingen databas.
 */

const ROOT = path.resolve(__dirname, "..");
const SCHEMA = readFileSync(path.join(ROOT, "prisma/schema.prisma"), "utf8");

function modelBody(name: string): string {
  const match = SCHEMA.match(new RegExp(`^model ${name} \\{([\\s\\S]*?)^\\}`, "m"));
  if (!match) throw new Error(`Hittar inte model ${name} i schema.prisma`);
  return match[1];
}

function indexes(name: string): string[] {
  return [...modelBody(name).matchAll(/@@index\(\[([^\]]+)\]/g)].map((m) =>
    m[1].replace(/\s+/g, "")
  );
}

describe("time_entries", () => {
  it("har ett index på företaget och utstämplingen", () => {
    expect(
      indexes("TimeEntry"),
      "Frågan efter pågående stämplingar per företag saknar sitt index. " +
        "Varje stämplingsskärm kör den var femte sekund."
    ).toContain("companyId,clockOutAt");
  });

  it("har kvar indexet för en persons öppna stämplingar", () => {
    expect(indexes("TimeEntry")).toContain("companyId,employeeId,clockOutAt");
  });
});
