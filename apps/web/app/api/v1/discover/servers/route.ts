import { jsonOk } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { serverIconPublicUrl } from "@/features/uploads/urls";

export async function GET() {
  const supabase = await createClient();

  const { data: servers } = await supabase
    .from("servers")
    .select(
      "id, name, description, icon_path, approximate_member_count, is_discoverable, discovery_enabled",
    )
    .eq("is_discoverable", true)
    .is("deleted_at", null)
    .order("approximate_member_count", { ascending: false })
    .limit(50);

  const { data: categories } = await supabase
    .from("discovery_categories")
    .select("*")
    .order("position");

  return jsonOk({
    categories: categories ?? [],
    servers: (servers ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      icon_url: serverIconPublicUrl(s.icon_path),
      approximate_member_count: s.approximate_member_count,
    })),
  });
}
