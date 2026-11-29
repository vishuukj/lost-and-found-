import { describe, it, expect } from 'vitest';
import {
  generateVerificationToken,
  hashPassword,
  hashVerificationToken,
  verifyPassword,
} from '../password';

describe('Password Hashing & Verification Token Utilities', () => {
  it('hashes and verifies a valid password with unique per-call salts', async () => {
    const hashA = await hashPassword('StrongPass123');
    const hashB = await hashPassword('StrongPass123');

    expect(hashA).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(hashA).not.toBe(hashB);

    expect(await verifyPassword('StrongPass123', hashA)).toBe(true);
    expect(await verifyPassword('StrongPass123', hashB)).toBe(true);
    expect(await verifyPassword('WrongPass123', hashA)).toBe(false);
  });

  it('rejects malformed stored password hashes safely', async () => {
    expect(await verifyPassword('StrongPass123', 'not-a-valid-hash')).toBe(false);
    expect(await verifyPassword('StrongPass123', 'scrypt$short$short')).toBe(false);
  });

  it('generates 64-hex verification tokens and deterministic SHA-256 digests', () => {
    const token = generateVerificationToken();
    expect(token).toMatch(/^[a-f0-9]{64}$/);

    const digestA = hashVerificationToken(token);
    const digestB = hashVerificationToken(token);
    expect(digestA).toMatch(/^[a-f0-9]{64}$/);
    expect(digestA).toBe(digestB);
    expect(digestA).not.toBe(token);
  });
});
