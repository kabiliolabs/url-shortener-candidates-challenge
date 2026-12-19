/**
 * Public base URL resolution.
 *
 * Kept out of the engine: "where the app is hosted" is infrastructure
 * configuration, not domain logic (the baseline had process.env.PUBLIC_URL
 * inside the engine, coupling the domain to the runtime environment).
 */
export function getPublicUrl(request: Request): string {
  const configured = process.env.PUBLIC_URL?.replace(/\/+$/, "");
  if (configured) {
    return configured;
  }
  return new URL(request.url).origin;
}
