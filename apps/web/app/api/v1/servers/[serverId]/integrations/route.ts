import { jsonError, jsonOk } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { Permission } from "@/lib/permissions/bits";

type Ctx = { params: Promise<{ serverId: string }> };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (t: string) => any };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { supabase } = auth;
  const db = supabase as unknown as Db;
  const { serverId } = await context.params;

  const { data: canManage } = await supabase.rpc("has_server_perm", {
    p_server_id: serverId,
    p_bit: Permission.MANAGE_SERVER,
  });
  if (!canManage) return jsonError("forbidden", "Missing MANAGE_SERVER", 403);

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;
  const b = body as { application_id?: string };
  if (!b.application_id) return jsonError("validation_error", "application_id is required", 400);

  const { data: app } = await db
    .from("applications")
    .select("id")
    .eq("id", b.application_id)
    .maybeSingle();
  if (!app) return jsonError("not_found", "Application not found", 404);

  const { data, error } = await db
    .from("server_integrations")
    .insert({
      server_id: serverId,
      application_id: b.application_id,
      enabled: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    if (/duplicate|unique/i.test(error?.message ?? "")) {
      return jsonError("conflict", "Integration already installed", 409);
    }
    return jsonError("create_failed", error?.message ?? "Failed", 400);
  }
  return jsonOk(data, 201);
}
