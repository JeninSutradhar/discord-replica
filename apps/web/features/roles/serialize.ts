import type { Tables } from "@/types/database";

type RoleRow = Tables<"server_roles">;

export function toRoleDto(row: RoleRow) {
  return {
    id: row.id,
    server_id: row.server_id,
    name: row.name,
    color: row.color,
    hoist: row.hoist,
    position: row.position,
    permissions: String(row.permissions),
    managed: row.managed,
    mentionable: row.mentionable,
    is_everyone: row.is_everyone,
    created_at: row.created_at,
  };
}

/** Discord-style audit action ints (subset). */
export const AuditAction = {
  MEMBER_KICK: 20,
  MEMBER_BAN_ADD: 22,
  MEMBER_BAN_REMOVE: 23,
  MEMBER_UPDATE: 24,
  MEMBER_TIMEOUT: 25,
  OWNER_TRANSFER: 1,
  ROLE_CREATE: 30,
  ROLE_UPDATE: 31,
  ROLE_DELETE: 32,
  CHANNEL_OVERWRITE_CREATE: 13,
  CHANNEL_OVERWRITE_UPDATE: 14,
  CHANNEL_OVERWRITE_DELETE: 15,
  SERVER_UPDATE: 1,
} as const;
