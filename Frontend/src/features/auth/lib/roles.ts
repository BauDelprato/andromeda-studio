export const ADMIN_ROLE = "Admin";

export function isAdminRole(role: string | null | undefined): boolean {
  return role?.trim().toLowerCase() === ADMIN_ROLE.toLowerCase();
}
