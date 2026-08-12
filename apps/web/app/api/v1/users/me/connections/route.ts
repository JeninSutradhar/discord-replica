import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { upsertConnectionSchema } from "@/lib/validators/profile";
import type { ProfileConnectionDto } from "@/features/users/serialize";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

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

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const { data, error } = await db
    .from("profile_connections")
    .select("*")
    .eq("user_id", user.id)
    .order("position", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk((data ?? []).map(toDto));
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = upsertConnectionSchema.safeParse(body);
  if (!parsed.success) return jsonValidationError(parsed.error);

  const { data, error } = await db
    .from("profile_connections")
    .upsert(
      {
        user_id: user.id,
        provider: parsed.data.provider.toLowerCase(),
        username: parsed.data.username.trim(),
        url: parsed.data.url ?? null,
        visibility: parsed.data.visibility ?? "everyone",
        position: parsed.data.position ?? 0,
        verified: true,
      },
      { onConflict: "user_id,provider" },
    )
    .select("*")
    .single();

  if (error || !data) return jsonError("upsert_failed", error?.message ?? "Failed", 400);
  return jsonOk(toDto(data), 201);
}
