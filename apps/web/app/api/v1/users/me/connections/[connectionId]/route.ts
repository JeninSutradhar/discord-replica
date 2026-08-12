import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

type Params = { params: Promise<{ connectionId: string }> };

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { connectionId } = await params;
  const db = supabase as unknown as Db;

  const { error } = await db
    .from("profile_connections")
    .delete()
    .eq("id", connectionId)
    .eq("user_id", user.id);

  if (error) return jsonError("delete_failed", error.message, 400);
  return jsonOk({ ok: true });
}
