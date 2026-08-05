import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function POST() {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const db = supabase as unknown as Db;

  const { data: entitlement, error: entErr } = await db
    .from("entitlements")
    .insert({
      user_id: user.id,
      sku: "nitro_classic",
    })
    .select("*")
    .single();

  if (entErr || !entitlement) {
    return jsonError("claim_failed", entErr?.message ?? "Failed to claim entitlement", 400);
  }

  const now = new Date().toISOString();
  const { error: profileErr } = await supabase
    .from("profiles")
    .update({ premium_type: 1, premium_since: now })
    .eq("id", user.id);

  if (profileErr) {
    return jsonError("claim_failed", profileErr.message, 400);
  }

  return jsonOk({ entitlement, premium_type: 1, premium_since: now }, 201);
}
