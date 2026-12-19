/**
 * Security headers shared by document responses (root headers()) and the
 * 302 redirect in s.$code: route headers() only decorates document
 * responses, so redirects thrown from loaders must set them explicitly.
 * Short links are open redirects by design, so the service should never
 * be framed or sniffed.
 */
export const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
} as const;
