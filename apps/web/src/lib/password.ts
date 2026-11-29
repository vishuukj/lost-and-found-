import crypto from 'node:crypto';

const SCRYPT_KEY_LENGTH = 64;
const SALT_BYTES = 16;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      SCRYPT_KEY_LENGTH,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      }
    );
  });
}

/**
 * Hashes a user password with per-password random salt using Node's memory-hard scrypt KDF.
 * Format: scrypt$<saltHex>$<derivedKeyHex>
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derivedKey = await scryptAsync(plainPassword, salt);
  return `scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export async function verifyPassword(
  plainPassword: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const [, saltHex, expectedHashHex] = parts;
  if (!saltHex || !expectedHashHex) {
    return false;
  }

  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expectedHash = Buffer.from(expectedHashHex, 'hex');
    if (salt.length !== SALT_BYTES || expectedHash.length !== SCRYPT_KEY_LENGTH) {
      return false;
    }

    const actualHash = await scryptAsync(plainPassword, salt);
    if (actualHash.length !== expectedHash.length) {
      return false;
    }

    return crypto.timingSafeEqual(actualHash, expectedHash);
  } catch {
    return false;
  }
}

/**
 * Generates a cryptographically strong 256-bit hex token for email verification links.
 */
export function generateVerificationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Computes the SHA-256 hex digest of a verification token so raw tokens are never stored in the DB.
 */
export function hashVerificationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
