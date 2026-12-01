"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui";

/**
 * VILKA ANSTÄLLDA SKÄRMEN VISAR, inuti rutan på Stämplingsskärmar (tillagt
 * 2026-12-01, kundens begäran).
 *
 * Bocken Alla anställda överst är ikryssad precis när alla är markerade, och
 * sparas då som "alla": skärmen visar också de som läggs upp senare. Annars
 * sparas de markerade. Se kiosk-employees.ts.
 *
 * Sökfältet bara filtrerar listan och skickas inte med. Markerade som inte
 * syns i sökningen står kvar som markerade.
 *
 * Rutan nollställer formuläret när den stängs. Bockarna är styrda av
 * React-state och inte av formuläret, så de lyssnar på `reset` och lägger
 * tillbaka det sparade urvalet, annars stod förra gångens ändringar kvar.
 */
export default function KioskEmployeesPicker({
  employees,
  selected,
}: {
  employees: { id: string; name: string }[];
  /** De valda, eller null när skärmen visar alla. */
  selected: string[] | null;
}) {
  // Nyckeln ändras bara när det SPARADE urvalet eller listan ändras, inte vid
  // varje ritning. Hämtas sidan om efter att någon annan sparat följer
  // bockarna med.
  const savedKey = `${employees.map((employee) => employee.id).join(",")}|${
    selected === null ? "*" : [...selected].sort().join(",")
  }`;
  const initial = useMemo(
    () => new Set(selected ?? employees.map((employee) => employee.id)),
    [savedKey]
  );

  const [picked, setPicked] = useState<Set<string>>(initial);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPicked(new Set(initial));
  }, [initial]);

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;

    function onReset() {
      setPicked(new Set(initial));
      setQuery("");
    }

    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);

  const all = employees.length > 0 && picked.size === employees.length;

  const needle = query.trim().toLocaleLowerCase("sv");
  const shown = needle
    ? employees.filter((employee) =>
        employee.name.toLocaleLowerCase("sv").includes(needle)
      )
    : employees;

  function toggle(id: string) {
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div ref={root} className="space-y-3">
      {all ? (
        <input type="hidden" name="all" value="1" />
      ) : (
        [...picked].map((id) => (
          <input key={id} type="hidden" name="employeeIds" value={id} />
        ))
      )}

      <Input
        type="search"
        placeholder="Sök anställd…"
        aria-label="Sök anställd"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter i sökfältet ska inte spara rutan.
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />

      <div className="rounded-md border border-neutral-200">
        <label className="flex cursor-pointer items-center gap-2.5 border-b border-neutral-200 bg-neutral-50 px-3 py-2.5 text-[13px] font-medium text-neutral-900">
          <input
            type="checkbox"
            checked={all}
            onChange={() =>
              setPicked(
                all ? new Set() : new Set(employees.map((employee) => employee.id))
              )
            }
            className="h-3.5 w-3.5 rounded border-neutral-300 text-blue-600 focus:ring-blue-600"
          />
          Alla anställda
          <span className="ml-auto font-normal tabular-nums text-neutral-600">
            {picked.size} av {employees.length}
          </span>
        </label>

        <ul className="max-h-72 overflow-y-auto py-1">
          {shown.map((employee) => (
            <li key={employee.id}>
              <label className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-[13px] text-neutral-900 hover:bg-neutral-50">
                <input
                  type="checkbox"
                  checked={picked.has(employee.id)}
                  onChange={() => toggle(employee.id)}
                  className="h-3.5 w-3.5 rounded border-neutral-300 text-blue-600 focus:ring-blue-600"
                />
                {employee.name}
              </label>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-3 py-2 text-[13px] text-neutral-600">
              Ingen träff på ”{query.trim()}”.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
