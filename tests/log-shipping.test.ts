import { describe, expect, it } from "vitest";
import { createShipper, redact } from "@/lib/log-shipping";

function recorder() {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return { ok: true };
  };
  return { calls, fetch };
}

const now = () => new Date("2026-11-30T08:00:00.000Z");

describe("loggskicket till Better Stack", () => {
  it("ersätter e-postadresser innan något lämnar servern", () => {
    expect(redact("Kunde inte skicka till anna.svensson@example.se: 550")).toBe(
      "Kunde inte skicka till [e-post]: 550"
    );
  });

  it("skickar en sats med nyckeln och adressen", async () => {
    const { calls, fetch } = recorder();
    const shipper = createShipper({ token: "abc", host: "s1.eu-nbg-2.betterstackdata.com/", fetch, now });
    shipper.add("error", ["Stämpling misslyckades", new Error("db nere")]);
    await shipper.flush();

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://s1.eu-nbg-2.betterstackdata.com");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer abc");
    const body = JSON.parse(calls[0].init.body as string);
    expect(body[0]).toMatchObject({ dt: "2026-11-30T08:00:00.000Z", level: "error" });
    expect(body[0].message).toContain("Stämpling misslyckades");
    expect(body[0].message).toContain("db nere");
    expect(shipper.pending()).toBe(0);
  });

  it("skickar ingenting när kön är tom", async () => {
    const { calls, fetch } = recorder();
    await createShipper({ token: "abc", host: "h", fetch }).flush();
    expect(calls).toHaveLength(0);
  });

  it("släpper de äldsta raderna när kön är full", () => {
    const shipper = createShipper({ token: "abc", host: "h", fetch: recorder().fetch, maxQueue: 3, maxBatch: 100 });
    for (let i = 0; i < 5; i++) shipper.add("info", [`rad ${i}`]);
    expect(shipper.pending()).toBe(3);
  });

  it("ett fel hos Better Stack kastas aldrig vidare", async () => {
    const shipper = createShipper({
      token: "abc",
      host: "h",
      fetch: async () => {
        throw new Error("nät nere");
      },
    });
    shipper.add("warn", ["något"]);
    await expect(shipper.flush()).resolves.toBeUndefined();
  });
});
