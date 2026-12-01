-- CreateIndex
CREATE INDEX "time_entries_company_id_clock_out_at_idx" ON "time_entries"("company_id", "clock_out_at");

