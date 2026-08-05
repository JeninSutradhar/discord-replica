import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { requireSupabaseServiceRoleKey, requireSupabaseUrl } from "./env";

/**
 * Service-role client — webhooks / jobs ONLY.
 * Never import from Client Components or user-facing Server Components.
 */
export function createAdminClient() {
  return createClient<Database>(requireSupabaseUrl(), requireSupabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
