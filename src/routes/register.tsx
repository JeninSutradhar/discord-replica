import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/marketing/AuthPages";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Register | Discord" }] }),
  component: RegisterPage,
});
