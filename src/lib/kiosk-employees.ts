import type { CompanyDb } from "./tenant";

/**
 * VILKA ANSTÄLLDA EN STÄMPLINGSSKÄRM VISAR (tillagt 2026-12-01, kundens
 * begäran).
 *
 * En kund stämplar på datorer där ibland bara en person sitter. Under
 * Inställningar, Stämplingsskärmar, väljs vilka som syns på varje skärm.
 *
 * Inga rader i `kiosk_device_employees` betyder ALLA aktiva anställda, också
 * de som läggs upp senare. Det är förvalet, och det enda läget en skärm haft
 * före 2026-12-01. Har skärmen rader visar den bara dem.
 *
 * Urvalet styr bara vad skärmen visar. Stämplingen prövar det inte: ett tryck
 * som legat i kön ska aldrig avvisas för att urvalet ändrats under tiden, och
 * arbetstid som inte registreras går inte att få tillbaka.
 */

export class KioskEmployeesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KioskEmployeesError";
  }
}

/**
 * De valda anställdas id för en skärm, eller null när skärmen visar alla.
 */
export async function selectedEmployeeIds(
  db: CompanyDb,
  kioskDeviceId: string
): Promise<string[] | null> {
  const rows = await db.kioskDeviceEmployee.findMany({
    where: { kioskDeviceId },
    select: { employeeId: true },
  });

  return rows.length > 0 ? rows.map((row) => row.employeeId) : null;
}

/**
 * Villkoret för de anställda skärmen ska visa, att lägga i `where`.
 *
 * Utan urval är det bara de aktiva, som förut. En vald anställd som
 * avaktiverats visas inte heller.
 */
export async function kioskEmployeeFilter(
  db: CompanyDb,
  kioskDeviceId: string
): Promise<{ active: true; id?: { in: string[] } }> {
  const ids = await selectedEmployeeIds(db, kioskDeviceId);
  return ids ? { active: true, id: { in: ids } } : { active: true };
}

/**
 * Sparar urvalet för en skärm.
 *
 * `null` betyder alla, och tar bort raderna. Annars ersätts urvalet med de
 * angivna, i en transaktion, så att skärmen aldrig hinner läsa ett halvt
 * urval. Bara aktiva anställda hos företaget tas emot: ett id från ett
 * formulär används aldrig rakt av.
 */
export async function setKioskEmployees(
  db: CompanyDb,
  companyId: string,
  kioskDeviceId: string,
  employeeIds: string[] | null
): Promise<void> {
  const device = await db.kioskDevice.findFirst({
    where: { id: kioskDeviceId },
    select: { id: true },
  });
  if (!device) throw new KioskEmployeesError("Skärmen finns inte längre.");

  if (employeeIds === null) {
    await db.kioskDeviceEmployee.deleteMany({ where: { kioskDeviceId } });
    return;
  }

  const unique = [...new Set(employeeIds)];
  const valid = await db.employee.findMany({
    where: { id: { in: unique }, active: true },
    select: { id: true },
  });

  if (valid.length === 0) {
    throw new KioskEmployeesError("Välj minst en anställd.");
  }

  await db.$transaction(async (tx) => {
    await tx.kioskDeviceEmployee.deleteMany({ where: { kioskDeviceId } });
    await tx.kioskDeviceEmployee.createMany({
      data: valid.map((employee) => ({
        companyId,
        kioskDeviceId,
        employeeId: employee.id,
      })),
    });
  });
}
