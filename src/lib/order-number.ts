/**
 * ORDRAR MED DET HÖGSTA NUMRET FÖRST.
 *
 * Nya ordrar får höga nummer, och det är dem man letar efter: på
 * stämplingsskärmen (ändrat 2026-10-07) och i panelens orderlistor (ändrat
 * 2026-12-04, kundens begäran).
 *
 * Sorteringen är NUMERISK och inte alfabetisk. Databasen kan bara det senare,
 * eftersom numret är en textsträng, och som text kommer "99" efter "426".
 * Nummer som inte är tal (en bokstav i serien, till exempel) hamnar sist och
 * sinsemellan i bokstavsordning, så att de har en bestämd plats i stället för
 * att hoppa omkring.
 *
 * Filen har inga importer, så att den går att läsa från både skärmen och
 * panelen och prövas utan databas (`tests/order-number.test.ts`).
 */
export function byOrderNumberDesc(
  a: { orderNumber: string },
  b: { orderNumber: string }
): number {
  const left = Number(a.orderNumber);
  const right = Number(b.orderNumber);

  const leftIsNumber = a.orderNumber.trim() !== "" && Number.isFinite(left);
  const rightIsNumber = b.orderNumber.trim() !== "" && Number.isFinite(right);

  if (leftIsNumber && rightIsNumber) return right - left;
  if (leftIsNumber) return -1;
  if (rightIsNumber) return 1;

  return a.orderNumber.localeCompare(b.orderNumber, "sv");
}
