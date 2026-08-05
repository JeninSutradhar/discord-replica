/** Client-side upload: sign → PUT bytes → complete. Returns media_id. */
export async function uploadFile(opts: {
  file: File;
  purpose: "avatar" | "banner" | "server_icon" | "attachment";
  channelId?: string;
  serverId?: string;
}): Promise<string> {
  const signRes = await fetch("/api/v1/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      purpose: opts.purpose,
      filename: opts.file.name,
      content_type: opts.file.type || "application/octet-stream",
      size_bytes: opts.file.size,
      channel_id: opts.channelId ?? null,
      server_id: opts.serverId ?? null,
    }),
  });
  const signJson = await signRes.json().catch(() => ({}));
  if (!signRes.ok) {
    throw new Error(signJson.error?.message ?? "Failed to sign upload");
  }

  const { media_id, upload_url } = signJson.data as {
    media_id: string;
    upload_url: string;
    token: string;
  };

  const put = await fetch(upload_url, {
    method: "PUT",
    headers: {
      "Content-Type": opts.file.type || "application/octet-stream",
    },
    body: opts.file,
  });
  if (!put.ok) {
    throw new Error(`Upload failed (${put.status})`);
  }

  const completeRes = await fetch(`/api/v1/uploads/${media_id}/complete`, { method: "POST" });
  const completeJson = await completeRes.json().catch(() => ({}));
  if (!completeRes.ok) {
    throw new Error(completeJson.error?.message ?? "Failed to complete upload");
  }

  return media_id;
}
