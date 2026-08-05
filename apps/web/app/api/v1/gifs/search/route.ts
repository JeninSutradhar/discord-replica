import { jsonError, jsonOk } from "@/lib/api";
import { requireUser } from "@/features/servers/auth";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth instanceof Response) return auth;

  const key = process.env.GIPHY_API_KEY;
  if (!key) {
    return jsonError("unavailable", "Giphy is not configured", 503);
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const limit = Math.min(48, Math.max(1, Number(searchParams.get("limit") ?? 24) || 24));

  const endpoint = q
    ? `https://api.giphy.com/v1/gifs/search?api_key=${encodeURIComponent(key)}&q=${encodeURIComponent(q)}&limit=${limit}&rating=pg-13&lang=en`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${encodeURIComponent(key)}&limit=${limit}&rating=pg-13`;

  try {
    const res = await fetch(endpoint, { next: { revalidate: 60 } });
    const json = (await res.json()) as {
      data?: Array<{
        id: string;
        title?: string;
        images?: {
          fixed_height?: { url?: string };
          downsized_medium?: { url?: string };
          original?: { url?: string };
        };
      }>;
      meta?: { status?: number; msg?: string };
    };

    if (!res.ok) {
      return jsonError("giphy_error", json.meta?.msg ?? "Giphy request failed", 502);
    }

    const gifs = (json.data ?? [])
      .map((g) => {
        const preview =
          g.images?.fixed_height?.url ??
          g.images?.downsized_medium?.url ??
          g.images?.original?.url;
        const url =
          g.images?.downsized_medium?.url ??
          g.images?.original?.url ??
          g.images?.fixed_height?.url;
        if (!url || !preview) return null;
        return {
          id: g.id,
          title: g.title || "GIF",
          url,
          preview_url: preview,
        };
      })
      .filter(Boolean);

    return jsonOk({ gifs, query: q || null });
  } catch (e) {
    return jsonError(
      "giphy_error",
      e instanceof Error ? e.message : "Giphy request failed",
      502,
    );
  }
}
