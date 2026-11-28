import { inviteCodeSchema } from '../http/schemas.js';
import { generateInviteCode } from './inviteCode.js';

describe('generateInviteCode', () => {
  it('creates unguessable url-safe codes that pass validation', () => {
    const codes = new Set(Array.from({ length: 50 }, generateInviteCode));
    expect(codes.size).toBe(50);
    for (const code of codes) {
      expect(inviteCodeSchema.safeParse(code).success).toBe(true);
    }
  });
});
