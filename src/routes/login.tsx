import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/marketing/AuthPages";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Login | Discord" }] }),
  component: LoginPage,
});
