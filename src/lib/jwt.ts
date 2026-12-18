/**
 * Edge- and Node-compatible JWT secret helper.
 * Fails closed (throws) when JWT_SECRET is not configured instead of falling
 * back to a weak hardcoded string.
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error("JWT_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}
