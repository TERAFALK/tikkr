"use client";

import { useEffect, useMemo, useState } from "react";

/**
 * KLOCKAN PÅ STÄMPLINGSSKÄRMEN (tillagt 2026-12-01, kundens begäran).
 *
 * Digital, med sekunder, i sidhuvudet. Den som stämplar ser då vilken tid
 * trycket får.
 *
 * Visar FÖRETAGETS tidszon och inte skärmens. En dator kan stå inställd på
 * fel zon, och stämplingen räknas i företagets.
 *
 * Går på SERVERNS klocka. Skärmens klocka mäts och litas inte på (§ 3 regel 2,
 * punch-time.ts), och en klocka på väggen som visar något annat än tiden
 * trycket får vore värre än ingen klocka. `offsetMs` är skillnaden mot
 * servern, mätt vid varje hämtning av läget. Innan den mätts gäller skärmens
 * egen klocka.
 *
 * Ritas först i webbläsaren. Serverns tid när sidan byggdes och webbläsarens
 * när den visas skiljer sig alltid, och React varnar då för olika innehåll.
 *
 * Varje ritning väntar till nästa hela sekund, så att sekunderna byter
 * jämnt och inte glider mot den riktiga sekunden.
 */
export default function KioskClock({
  timeZone,
  offsetMs,
}: {
  timeZone: string;
  offsetMs: number;
}) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function tick() {
      const current = Date.now() + offsetMs;
      setNow(current);
      timer = setTimeout(tick, 1000 - (current % 1000) + 5);
    }

    tick();
    return () => clearTimeout(timer);
  }, [offsetMs]);

  const format = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("sv-SE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
        timeZone,
      });
    } catch {
      // En okänd zon ska inte släcka skärmen.
      return new Intl.DateTimeFormat("sv-SE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      });
    }
  }, [timeZone]);

  if (now === null) return null;

  const parts = format.formatToParts(new Date(now));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  return (
    <time
      dateTime={new Date(now).toISOString()}
      className="font-semibold tabular-nums tracking-tight text-fjord"
      aria-label="Klockan"
    >
      <span className="text-[32px] leading-none">
        {part("hour")}:{part("minute")}
      </span>
      <span className="text-[32px] leading-none text-skiffer">
        :{part("second")}
      </span>
    </time>
  );
}
