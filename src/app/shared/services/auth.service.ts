/**
 * Authentication service with secure password hashing using Web Crypto API (SHA-256).
 * For a real production app, this would be done server-side with BCrypt.
 */

/**
 * Generates a SHA-256 hash of the password using the Web Crypto API.
 * Returns a hex-encoded string.
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Verifies a password against a stored SHA-256 hash.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const hash = await hashPassword(password);
  return hash === storedHash;
}

/**
 * Generates a cryptographically secure random token for password reset.
 */
export function generateResetToken(): string {
  const array = new Uint32Array(8);
  crypto.getRandomValues(array);
  return Array.from(array, v => v.toString(36)).join('');
}

/**
 * Creates a password reset token with expiry timestamp.
 */
export function createResetToken(expiryMinutes = 30): { token: string; expiresAt: number } {
  return {
    token: generateResetToken(),
    expiresAt: Date.now() + expiryMinutes * 60 * 1000,
  };
}

/**
 * Checks if a reset token is still valid.
 */
export function isTokenValid(expiresAt: number): boolean {
  return Date.now() < expiresAt;
}