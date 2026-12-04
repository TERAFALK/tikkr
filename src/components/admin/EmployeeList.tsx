"use client";

import Link from "next/link";
import { useState } from "react";
import { Card, Input } from "@/components/ui";

/**
 * PERSONLISTAN BREDVID TIDRAPPORTEN (beslutat 2026-12-04, produktägarens val).
 *
 * Den anställda valdes i en rullista bland periodens fält. Den som går igenom
 * personalen öppnade listan, letade upp nästa namn och väntade på sidan, en
 * gång per person. Nu står alla i en kolumn bredvid rapporten, och ett tryck
 * på ett namn byter rapporten. Perioden följer med.
 *
 * Sökfältet bara filtrerar listan. Det syns över tolv anställda, samma gräns
 * som bokstavsraderna på stämplingsskärmen.
 *
 * Under `lg` är listan en rad med den valda personen, som fälls ut. En kolumn
 * bredvid rapporten ryms inte på en telefon.
 */
export default function EmployeeList({
  employees,
  selectedId,
  from,
  to,
}: {
  employees: {
    id: string;
    name: string;
    employeeNumber: string | null;
    active: boolean;
  }[];
  selectedId: string;
  /** Perioden som `yyyy-mm-dd`, så att den står kvar när personen byts. */
  from: string;
  to: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const needle = query.trim().toLocaleLowerCase("sv");
  const shown = needle
    ? employees.filter(
        (employee) =>
          employee.name.toLocaleLowerCase("sv").includes(needle) ||
          (employee.employeeNumber ?? "").toLocaleLowerCase("sv").includes(needle)
      )
    : employees;

  const selected = employees.find((employee) => employee.id === selectedId);

  function href(id: string) {
    const params = new URLSearchParams({ anstalld: id, from, to });
    return `/admin/tidrapport?${params.toString()}`;
  }

  return (
    <Card className="lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100vh-2rem)] lg:flex-col">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-medium text-neutral-900 lg:hidden"
      >
        <span className="truncate">{selected?.name ?? "Anställda"}</span>
        <span aria-hidden="true" className="text-neutral-600">
          {open ? "▴" : "▾"}
        </span>
      </button>

      <div
        className={`${open ? "flex" : "hidden"} min-h-0 flex-col border-t border-neutral-200 lg:flex lg:border-t-0`}
      >
        <p className="hidden px-4 pt-4 pb-2 text-[13px] font-semibold text-neutral-900 lg:block">
          Anställda
        </p>

        {employees.length > 12 && (
          <div className="px-3 pt-3 pb-2 lg:pt-0">
            <Input
              type="search"
              placeholder="Sök anställd…"
              aria-label="Sök anställd"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        )}

        <ul className="max-h-80 overflow-y-auto py-1 lg:max-h-none lg:min-h-0 lg:flex-1">
          {shown.map((employee) => {
            const current = employee.id === selectedId;

            return (
              <li key={employee.id}>
                <Link
                  href={href(employee.id)}
                  scroll={false}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex items-baseline justify-between gap-2 px-4 py-2 text-[13px] ${
                    current
                      ? "bg-neutral-100 font-medium text-fjord"
                      : employee.active
                        ? "text-neutral-800 hover:bg-neutral-50"
                        : "text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  <span className="truncate">
                    {employee.name}
                    {employee.active ? "" : " (avaktiverad)"}
                  </span>
                  {employee.employeeNumber && (
                    <span className="shrink-0 tabular-nums text-neutral-600">
                      {employee.employeeNumber}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
          {shown.length === 0 && (
            <li className="px-4 py-2 text-[13px] text-neutral-600">
              Ingen träff på ”{query.trim()}”.
            </li>
          )}
        </ul>
      </div>
    </Card>
  );
}
