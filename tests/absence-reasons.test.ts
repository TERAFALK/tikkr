import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { unsafeGlobalPrisma } from "@/lib/db";
import { forCompany } from "@/lib/tenant";
import { removeUnusedAbsenceReason } from "@/lib/absence";

/**
 * EN OANVÄND FRÅNVAROORSAK GÅR ATT TA BORT (2026-11-28).
 *
 * En orsak med registrerad frånvaro ska stå kvar, eftersom posterna ska gå att
 * läsa om ett år. Och id:t kommer från ett formulär, så en annan kunds orsak
 * får aldrig gå att ta bort den vägen.
 */

let companyId: string;
let otherCompanyId: string;

beforeEach(async () => {
  const unique = Math.random().toString(36).slice(2, 8);
  companyId = (
    await unsafeGlobalPrisma.company.create({
      data: { name: `Orsakstest ${unique}` },
    })
  ).id;
  otherCompanyId = (
    await unsafeGlobalPrisma.company.create({
      data: { name: `Orsakstest grannen ${unique}` },
    })
  ).id;
});

afterEach(async () => {
  await unsafeGlobalPrisma.company.deleteMany({
    where: { name: { startsWith: "Orsakstest " } },
  });
});

async function reason(company: string, name: string): Promise<string> {
  return (
    await unsafeGlobalPrisma.absenceReason.create({
      data: { companyId: company, name },
    })
  ).id;
}

describe("removeUnusedAbsenceReason", () => {
  it("tar bort en orsak utan frånvaro", async () => {
    const vab = await reason(companyId, "Vård av barn");

    expect(await removeUnusedAbsenceReason(forCompany(companyId), vab)).toBe(true);
    expect(await unsafeGlobalPrisma.absenceReason.findUnique({ where: { id: vab } })).toBeNull();
  });

  it("låter en orsak med registrerad frånvaro stå kvar", async () => {
    const sjuk = await reason(companyId, "Sjuk");
    const anna = (
      await unsafeGlobalPrisma.employee.create({ data: { companyId, name: "Anna" } })
    ).id;
    await unsafeGlobalPrisma.absence.create({
      data: {
        companyId,
        employeeId: anna,
        date: new Date("2026-11-02T00:00:00Z"),
        reasonId: sjuk,
        createdByEmail: "chef@test.se",
      },
    });

    expect(await removeUnusedAbsenceReason(forCompany(companyId), sjuk)).toBe(false);
    expect(await unsafeGlobalPrisma.absenceReason.findUnique({ where: { id: sjuk } })).not.toBeNull();
  });

  it("rör aldrig en annan kunds orsak", async () => {
    const theirs = await reason(otherCompanyId, "Semester");

    expect(await removeUnusedAbsenceReason(forCompany(companyId), theirs)).toBe(false);
    expect(await unsafeGlobalPrisma.absenceReason.findUnique({ where: { id: theirs } })).not.toBeNull();
  });
});
