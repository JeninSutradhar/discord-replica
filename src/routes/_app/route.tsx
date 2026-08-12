import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/discord/AppShell";

export const Route = createFileRoute("/_app")({
  component: AppShell,
});
// Pathless layout: children map to /channels, /discover, /settings, /servers
