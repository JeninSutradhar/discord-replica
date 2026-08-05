import { jsonOk } from "@/lib/api";

export async function GET() {
  return jsonOk({
    ok: true,
    version: process.env.npm_package_version ?? "0.1.0",
    time: new Date().toISOString(),
  });
}
