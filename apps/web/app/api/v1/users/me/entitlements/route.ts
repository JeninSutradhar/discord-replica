import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as unknown as { from: (t: string) => any };

  const { data, error } = await db
    .from("entitlements")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}
