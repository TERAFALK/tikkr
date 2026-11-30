import { format } from "node:util";

// Skickar serverns loggrader till Better Stack, utöver att skriva dem som
// förut. Gör ingenting utan BETTER_STACK_SOURCE_TOKEN och
// BETTER_STACK_INGEST_HOST, så labbet och CI skickar ingenting.
//
// Appen skickar själv i stället för en insamlare i en egen container
// (beslutat 2026-11-30, se CLAUDE.md § 5): två containrar, ingen åtkomst till
// Docker. Priset är att det som händer innan appen startat inte kommer med,
// men en app som inte startar fångas av upptidskollen.
//
// Better Stack är ett underbiträde, och raderna lämnar servern. Därför:
// - e-postadresser ersätts innan något skickas,
// - ett fel här syns aldrig för användaren och stoppar aldrig en begäran,
// - kön har ett tak, så en Better Stack som inte svarar inte äter minnet.

type Level = "debug" | "info" | "warn" | "error";

export type LogRecord = { dt: string; level: Level; message: string };

type Fetch = (url: string, init: RequestInit) => Promise<{ ok: boolean }>;

export type ShipperOptions = {
  token: string;
  host: string;
  fetch?: Fetch;
  flushEveryMs?: number;
  maxBatch?: number;
  maxQueue?: number;
  now?: () => Date;
};

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

export function redact(message: string): string {
  return message.replace(EMAIL, "[e-post]");
}

export function createShipper(options: ShipperOptions) {
  const send = options.fetch ?? (globalThis.fetch as Fetch);
  const maxBatch = options.maxBatch ?? 100;
  const maxQueue = options.maxQueue ?? 1000;
  const now = options.now ?? (() => new Date());
  const url = `https://${options.host.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  let queue: LogRecord[] = [];
  let sending = false;

  function add(level: Level, args: unknown[]) {
    if (queue.length >= maxQueue) queue.shift();
    queue.push({ dt: now().toISOString(), level, message: redact(format(...args)) });
    if (queue.length >= maxBatch) void flush();
  }

  async function flush() {
    if (sending || queue.length === 0) return;
    sending = true;
    const batch = queue.slice(0, maxBatch);
    queue = queue.slice(batch.length);
    try {
      await send(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${options.token}`,
        },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // Raderna släpps. Att logga felet här skulle skicka det i nästa sats,
      // och en Better Stack som inte svarar skulle mata sig själv.
    } finally {
      sending = false;
    }
  }

  return { add, flush, pending: () => queue.length };
}

const LEVELS: Record<"log" | "info" | "warn" | "error" | "debug", Level> = {
  log: "info",
  info: "info",
  warn: "warn",
  error: "error",
  debug: "debug",
};

let installed = false;

/** Kopplar in skicket på `console`. Kallas en gång, från instrumentation.ts. */
export function installLogShipping(env: NodeJS.ProcessEnv = process.env) {
  const token = env.BETTER_STACK_SOURCE_TOKEN?.trim();
  const host = env.BETTER_STACK_INGEST_HOST?.trim();
  if (installed || !token || !host) return;
  installed = true;

  const shipper = createShipper({ token, host });
  for (const name of Object.keys(LEVELS) as (keyof typeof LEVELS)[]) {
    const original = console[name].bind(console);
    console[name] = (...args: unknown[]) => {
      original(...args);
      try {
        shipper.add(LEVELS[name], args);
      } catch {
        // Loggningen får aldrig fälla det den loggar.
      }
    };
  }
  setInterval(() => void shipper.flush(), 5_000).unref();
}
