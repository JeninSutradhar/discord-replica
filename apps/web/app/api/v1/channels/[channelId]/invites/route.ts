import { jsonError, jsonOk, jsonValidationError } from "@/lib/api";
import { parseJsonBody, requireUser } from "@/features/servers/auth";
import { generateInviteCode, inviteExpiresAt } from "@/lib/invite-code";
import { createInviteSchema } from "@/lib/validators/servers";

type Ctx = { params: Promise<{ channelId: string }> };

export async function POST(request: Request, context: Ctx) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;
  const { user, supabase } = auth;
  const { channelId } = await context.params;

  const body = await parseJsonBody(request);
  if (body instanceof Response) return body;

  const parsed = createInviteSchema.safeParse(body ?? {});
  if (!parsed.success) {
    return jsonValidationError(parsed.error);
  }

  const { data: channel, error: channelError } = await supabase
    .from("channels")
    .select("id, server_id")
    .eq("id", channelId)
    .is("deleted_at", null)
    .maybeSingle();

  if (channelError || !channel || !channel.server_id) {
    return jsonError("not_found", "Channel not found", 404);
  }

  const maxAge = parsed.data.max_age;
  const expiresAt = inviteExpiresAt(maxAge);

  let lastError: string | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateInviteCode();
    const { data, error } = await supabase
      .from("invites")
      .insert({
        code,
        server_id: channel.server_id,
        channel_id: channel.id,
        inviter_id: user.id,
        max_age: maxAge,
        max_uses: parsed.data.max_uses,
        temporary: parsed.data.temporary,
        expires_at: expiresAt,
      })
      .select("code")
      .single();

    if (!error && data) {
      const origin = new URL(request.url).origin;
      return jsonOk(
        {
          code: data.code,
          url: `${origin}/invite/${data.code}`,
        },
        201,
      );
    }

    lastError = error?.message ?? "insert failed";
    if (error && !/duplicate|unique/i.test(error.message)) {
      const status = /permission|policy/i.test(error.message) ? 403 : 400;
      return jsonError(status === 403 ? "forbidden" : "create_failed", error.message, status);
    }
  }

  return jsonError("create_failed", lastError ?? "Could not allocate invite code", 500);
}
