export type Role = 'manager';

export const ROLES: Record<Role, { label: string; canPublish: boolean; canDeleteDish: boolean; canWage: boolean }> = {
  manager: { label: '店長', canPublish: true, canDeleteDish: true, canWage: true },
};

export const roleForPhrase = (input: string, env: { ADMIN_PASSPHRASE?: string; STAFF_PASSPHRASE?: string }): Role | null => {
  const value = String(input ?? '').trim().toUpperCase();
  const list = (secret?: string) =>
    String(secret ?? '')
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
  const admins = list(env.ADMIN_PASSPHRASE);
  // Retired credentials only deny a collision. They never grant access.
  const staffs = list(env.STAFF_PASSPHRASE);
  return admins.includes(value) && !staffs.includes(value) ? 'manager' : null;
};

export function validRole(role: unknown): role is Role {
  return role === 'manager';
}

export function userInfo(role: Role) {
  return { role, name: ROLES[role].label, ...ROLES[role] };
}
