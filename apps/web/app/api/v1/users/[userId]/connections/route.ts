import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";
import type { ProfileConnectionDto } from "@/features/users/serialize";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

type Params = { params: Promise<{ userId: string }> };

function toDto(row: {
  id: string;
  provider: string;
  username: string;
  url: string | null;
  verified: boolean;
  visibility: string;
  position: number;
}): ProfileConnectionDto {
  return {
    id: row.id,
    provider: row.provider,
    username: row.username,
    url: row.url,
    verified: row.verified,
    visibility: row.visibility,
    position: row.position,
  };
}

export async function GET(_request: Request, { params }: Params) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { userId } = await params;
  const { supabase } = auth;
  const db = supabase as unknown as Db;

  const { data, error } = await db
    .from("profile_connections")
    .select("*")
    .eq("user_id", userId)
    .eq("visibility", "everyone")
    .order("position", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk((data ?? []).map(toDto));
}
