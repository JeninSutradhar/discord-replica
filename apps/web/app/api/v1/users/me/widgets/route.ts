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
    .from("profile_widgets")
    .select("*")
    .eq("user_id", user.id)
    .order("position", { ascending: true });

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
  const b = body as {
    type?: string;
    title?: string;
    payload?: Record<string, unknown>;
    position?: number;
  };
  if (!b.type?.trim() || !b.title?.trim()) {
    return jsonError("validation_error", "type and title are required", 400);
  }

  const { data, error } = await db
    .from("profile_widgets")
    .insert({
      user_id: user.id,
      type: b.type.trim(),
      title: b.title.trim(),
      payload: b.payload ?? {},
      position: b.position ?? 0,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError("create_failed", error?.message ?? "Failed", 400);
  return jsonOk(data, 201);
}
