import { hashPassword, verifyAgainstNothing, verifyPassword } from './passwords.js';

describe('passwords', () => {
  it('verifies the password a hash was made from', async () => {
    const stored = await hashPassword('correct horse');
    expect(stored).not.toContain('correct horse');
    await expect(verifyPassword('correct horse', stored)).resolves.toBe(true);
    await expect(verifyPassword('wrong horse', stored)).resolves.toBe(false);
  });

  it('salts every hash', async () => {
    expect(await hashPassword('same password')).not.toBe(await hashPassword('same password'));
  });

  it('rejects malformed stored hashes', async () => {
    await expect(verifyPassword('anything', 'no-dot')).resolves.toBe(false);
    await expect(verifyPassword('anything', 'c2FsdA.c2hvcnQ')).resolves.toBe(false);
  });

  it('always fails when there is no member to check against', async () => {
    await expect(verifyAgainstNothing('anything')).resolves.toBe(false);
  });
});
