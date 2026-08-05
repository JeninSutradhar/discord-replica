import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ userId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const { userId } = await context.params;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as unknown as { from: (t: string) => any };

  const { data, error } = await db
    .from("profile_widgets")
    .select("*")
    .eq("user_id", userId)
    .order("position", { ascending: true });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}
