/**
 * Formats a role identifier (e.g. "PROPERTY_MANAGER") into a human-friendly title.
 */
export function formatRoleTitle(role: string): string {
  return role
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

