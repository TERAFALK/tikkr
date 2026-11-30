// Körs en gång när servern startar. Se src/lib/log-shipping.ts.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { installLogShipping } = await import("@/lib/log-shipping");
  installLogShipping();
}
