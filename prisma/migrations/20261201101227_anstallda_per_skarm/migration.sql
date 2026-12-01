-- CreateTable
CREATE TABLE "kiosk_device_employees" (
    "id" TEXT NOT NULL,
    "company_id" TEXT NOT NULL,
    "kiosk_device_id" TEXT NOT NULL,
    "employee_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "kiosk_device_employees_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "kiosk_device_employees_company_id_idx" ON "kiosk_device_employees"("company_id");

-- CreateIndex
CREATE INDEX "kiosk_device_employees_employee_id_idx" ON "kiosk_device_employees"("employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "kiosk_device_employees_kiosk_device_id_employee_id_key" ON "kiosk_device_employees"("kiosk_device_id", "employee_id");

-- AddForeignKey
ALTER TABLE "kiosk_device_employees" ADD CONSTRAINT "kiosk_device_employees_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kiosk_device_employees" ADD CONSTRAINT "kiosk_device_employees_kiosk_device_id_fkey" FOREIGN KEY ("kiosk_device_id") REFERENCES "kiosk_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kiosk_device_employees" ADD CONSTRAINT "kiosk_device_employees_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

