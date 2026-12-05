/**
 * Runs once when a Next.js server starts. Validates the configuration so a
 * missing variable stops the server with a clear message instead of failing
 * on the first request.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getServerConfig } = await import("@/lib/config/server");
    getServerConfig();
  }
}
