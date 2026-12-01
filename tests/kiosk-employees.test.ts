import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { unsafeGlobalPrisma } from "@/lib/db";
import { forCompany } from "@/lib/tenant";
import {
  KioskEmployeesError,
  kioskEmployeeFilter,
  selectedEmployeeIds,
  setKioskEmployees,
} from "@/lib/kiosk-employees";

/**
 * VILKA ANSTÄLLDA EN STÄMPLINGSSKÄRM VISAR (2026-12-01).
 *
 * Inga rader är alla. Annars bara de valda, och bara aktiva anställda hos
 * samma företag går att välja.
 */

let companyId: string;
let otherCompanyId: string;
let skarm: string;
let annanSkarm: string;
let anna: string;
let bertil: string;
let slutat: string;
let grannensAnstallda: string;
let grannensSkarm: string;

beforeEach(async () => {
  const unique = Math.random().toString(36).slice(2, 8);

  companyId = (
    await unsafeGlobalPrisma.company.create({
      data: { name: `Skärmurval ${unique}` },
    })
  ).id;
  otherCompanyId = (
    await unsafeGlobalPrisma.company.create({
      data: { name: `Skärmurval grannen ${unique}` },
    })
  ).id;

  skarm = (
    await unsafeGlobalPrisma.kioskDevice.create({
      data: { companyId, name: "Kontoret" },
    })
  ).id;
  annanSkarm = (
    await unsafeGlobalPrisma.kioskDevice.create({
      data: { companyId, name: "Verkstaden" },
    })
  ).id;

  anna = (
    await unsafeGlobalPrisma.employee.create({ data: { companyId, name: "Anna" } })
  ).id;
  bertil = (
    await unsafeGlobalPrisma.employee.create({ data: { companyId, name: "Bertil" } })
  ).id;
  slutat = (
    await unsafeGlobalPrisma.employee.create({
      data: { companyId, name: "Slutat", active: false },
    })
  ).id;

  grannensAnstallda = (
    await unsafeGlobalPrisma.employee.create({
      data: { companyId: otherCompanyId, name: "Grannen" },
    })
  ).id;
  grannensSkarm = (
    await unsafeGlobalPrisma.kioskDevice.create({
      data: { companyId: otherCompanyId, name: "Grannens" },
    })
  ).id;
});

afterEach(async () => {
  await unsafeGlobalPrisma.company.deleteMany({
    where: { id: { in: [companyId, otherCompanyId] } },
  });
});

async function visas(deviceId: string): Promise<string[]> {
  const db = forCompany(companyId);
  const rows = await db.employee.findMany({
    where: await kioskEmployeeFilter(db, deviceId),
    orderBy: { name: "asc" },
    select: { name: true },
  });
  return rows.map((row) => row.name);
}

describe("anställda per stämplingsskärm", () => {
  it("utan urval visar skärmen alla aktiva", async () => {
    expect(await selectedEmployeeIds(forCompany(companyId), skarm)).toBeNull();
    expect(await visas(skarm)).toEqual(["Anna", "Bertil"]);
  });

  it("med urval visar skärmen bara de valda, och bara på den skärmen", async () => {
    await setKioskEmployees(forCompany(companyId), companyId, skarm, [anna]);

    expect(await visas(skarm)).toEqual(["Anna"]);
    expect(await visas(annanSkarm)).toEqual(["Anna", "Bertil"]);
  });

  it("en nyanställd syns på en skärm med alla, men inte på en med urval", async () => {
    await setKioskEmployees(forCompany(companyId), companyId, skarm, [anna]);
    await unsafeGlobalPrisma.employee.create({ data: { companyId, name: "Cecilia" } });

    expect(await visas(skarm)).toEqual(["Anna"]);
    expect(await visas(annanSkarm)).toEqual(["Anna", "Bertil", "Cecilia"]);
  });

  it("alla tar bort urvalet", async () => {
    const db = forCompany(companyId);
    await setKioskEmployees(db, companyId, skarm, [anna]);
    await setKioskEmployees(db, companyId, skarm, null);

    expect(await selectedEmployeeIds(db, skarm)).toBeNull();
    expect(await visas(skarm)).toEqual(["Anna", "Bertil"]);
  });

  it("ett nytt urval ersätter det gamla", async () => {
    const db = forCompany(companyId);
    await setKioskEmployees(db, companyId, skarm, [anna]);
    await setKioskEmployees(db, companyId, skarm, [bertil, bertil]);

    expect(await selectedEmployeeIds(db, skarm)).toEqual([bertil]);
  });

  it("en avaktiverad anställd går inte att välja och visas inte", async () => {
    const db = forCompany(companyId);
    await setKioskEmployees(db, companyId, skarm, [anna, slutat]);
    expect(await selectedEmployeeIds(db, skarm)).toEqual([anna]);

    await unsafeGlobalPrisma.employee.update({
      where: { id: anna },
      data: { active: false },
    });
    expect(await visas(skarm)).toEqual([]);
  });

  it("ett tomt urval sparas inte, och det gamla står kvar", async () => {
    const db = forCompany(companyId);
    await setKioskEmployees(db, companyId, skarm, [anna]);

    await expect(
      setKioskEmployees(db, companyId, skarm, [slutat])
    ).rejects.toBeInstanceOf(KioskEmployeesError);
    expect(await selectedEmployeeIds(db, skarm)).toEqual([anna]);
  });

  it("en annan kunds anställda går inte att välja", async () => {
    await expect(
      setKioskEmployees(forCompany(companyId), companyId, skarm, [grannensAnstallda])
    ).rejects.toBeInstanceOf(KioskEmployeesError);
    expect(
      await unsafeGlobalPrisma.kioskDeviceEmployee.count({
        where: { employeeId: grannensAnstallda },
      })
    ).toBe(0);
  });

  it("en annan kunds skärm går inte att ändra", async () => {
    await expect(
      setKioskEmployees(forCompany(companyId), companyId, grannensSkarm, [anna])
    ).rejects.toBeInstanceOf(KioskEmployeesError);
    expect(
      await unsafeGlobalPrisma.kioskDeviceEmployee.count({
        where: { kioskDeviceId: grannensSkarm },
      })
    ).toBe(0);
  });

  it("en borttagen skärm tar urvalet med sig", async () => {
    await setKioskEmployees(forCompany(companyId), companyId, skarm, [anna]);
    await unsafeGlobalPrisma.kioskDevice.delete({ where: { id: skarm } });

    expect(
      await unsafeGlobalPrisma.kioskDeviceEmployee.count({
        where: { kioskDeviceId: skarm },
      })
    ).toBe(0);
  });
});
