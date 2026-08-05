import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const { data, error } = await db
    .from("applications")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { name?: string; description?: string };
  if (!b.name?.trim()) return jsonError("validation_error", "name is required", 400);

  const { data, error } = await db
    .from("applications")
    .insert({
      owner_id: user.id,
      name: b.name.trim(),
      description: b.description ?? null,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
