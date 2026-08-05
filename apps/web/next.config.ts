import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  // Next treats `@` specially in some path cases; keep Discord's public URL
  // while routing to a safe dynamic segment.
  async rewrites() {
    return [
      { source: "/channels/@me", destination: "/channels/me" },
      { source: "/channels/@me/:path*", destination: "/channels/me/:path*" },
      { source: "/api/v1/users/@me/dms", destination: "/api/v1/users/me/dms" },
      { source: "/api/v1/users/@me/dms/:path*", destination: "/api/v1/users/me/dms/:path*" },
      {
        source: "/api/v1/channels/:channelId/messages/:messageId/reactions/:emoji/@me",
        destination: "/api/v1/channels/:channelId/messages/:messageId/reactions/:emoji/me",
      },
      { source: "/api/v1/users/@me/inbox", destination: "/api/v1/users/me/inbox" },
      { source: "/api/v1/users/@me/inbox/:path*", destination: "/api/v1/users/me/inbox/:path*" },
    ];
  },
};

export default nextConfig;
