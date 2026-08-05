import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

type Ctx = { params: Promise<{ itemId?: string }> };

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;

  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 50) || 50, 1), 100);

  let q = supabase
    .from("notification_inbox_items")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (category === "mentions") q = q.eq("category", "mention");
  if (url.searchParams.get("unread") === "1") q = q.is("read_at", null);

  const { data, error } = await q;
  if (error) return jsonError("list_failed", error.message, 400);
  return jsonOk(data ?? []);
}

export async function POST(request: Request) {
  // read-all when no itemId path — mounted at /inbox/read-all separately
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const body = (await request.json().catch(() => ({}))) as { ids?: string[] };

  const now = new Date().toISOString();
  if (body.ids?.length) {
    const { error } = await supabase
      .from("notification_inbox_items")
      .update({ read_at: now })
      .eq("user_id", user.id)
      .in("id", body.ids);
    if (error) return jsonError("update_failed", error.message, 400);
  } else {
    const { error } = await supabase
      .from("notification_inbox_items")
      .update({ read_at: now })
      .eq("user_id", user.id)
      .is("read_at", null);
    if (error) return jsonError("update_failed", error.message, 400);
  }
  return jsonOk({ ok: true });
}
