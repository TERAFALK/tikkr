import { describe, it, expect } from "vitest";
import { byOrderNumberDesc } from "@/lib/order-number";

/**
 * HÖGSTA ORDERNUMRET FÖRST, på skärmen och i panelen (2026-12-04).
 *
 * Numret är text, och som text kommer "99" efter "426".
 */
function sorted(numbers: string[]): string[] {
  return numbers
    .map((orderNumber) => ({ orderNumber }))
    .sort(byOrderNumberDesc)
    .map((order) => order.orderNumber);
}

describe("ordernummer, högsta först", () => {
  it("sorterar som tal och inte som text", () => {
    expect(sorted(["99", "426", "2601", "1000"])).toEqual([
      "2601",
      "1000",
      "426",
      "99",
    ]);
  });

  it("lägger nummer som inte är tal sist, i bokstavsordning", () => {
    expect(sorted(["B-12", "5", "A-3", "40"])).toEqual(["40", "5", "A-3", "B-12"]);
  });
});
