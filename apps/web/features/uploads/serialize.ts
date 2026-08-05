import type { Tables } from "@/types/database";

export type MediaObjectRow = Tables<"media_objects">;

export function toMediaObjectDto(row: MediaObjectRow) {
  return {
    id: row.id,
    bucket: row.bucket,
    path: row.path,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    purpose: row.purpose,
    status: row.status,
    created_at: row.created_at,
  };
}
