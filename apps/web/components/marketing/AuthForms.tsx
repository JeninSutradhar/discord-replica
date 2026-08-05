"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

type ApiError = { error?: { message?: string } };

async function postJson<T>(url: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as { data?: T } & ApiError;
  if (!res.ok) {
    return { ok: false, message: json.error?.message ?? "Something went wrong" };
  }
  return { ok: true, data: json.data as T };
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/channels/@me";
  const oauthError = searchParams.get("error") === "oauth";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(oauthError ? "OAuth sign-in failed" : null);
  const [loading, setLoading] = useState(false);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await postJson<{ user_id: string }>("/api/v1/auth/login", { email, password });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    router.push(next.startsWith("/") ? next : "/channels/@me");
    router.refresh();
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#5865f2] px-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1a1a2e] via-[#404eed] to-[#6a35d1]" />

      <Link href="/" className="absolute top-6 left-6 z-10 text-white">
        <svg viewBox="0 0 28 20" className="h-6 w-8 fill-white" aria-hidden>
          <path d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318965 17.6584 0C17.4062 0.461838 17.1749 0.934918 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0283 1.4184C10.819 0.934918 10.5936 0.461838 10.3369 0C8.48454 0.318965 6.68105 0.882696 4.96961 1.68537C1.56784 6.77135 0.649832 11.7313 1.11244 16.615C3.10102 18.1207 5.32363 19.2691 7.68979 20C8.22255 19.2751 8.69335 18.5087 9.09693 17.7113C8.34122 17.4258 7.6116 17.0722 6.91695 16.6557C7.10093 16.5209 7.28001 16.3838 7.4534 16.2467C11.5286 18.1994 16.2612 18.1994 20.3382 16.2467C20.5152 16.3948 20.6934 16.5319 20.8737 16.6557C20.1782 17.0729 19.4468 17.4278 18.6902 17.7145C19.0938 18.5085 19.5641 19.2752 20.0951 20C22.4643 19.2721 24.6889 18.1247 26.6778 16.6194C27.2203 10.9591 25.7612 6.04572 23.0212 1.67671ZM9.6817 13.6116C8.39942 13.6116 7.34065 12.4144 7.34065 10.9434C7.34065 9.47237 8.36248 8.26476 9.67765 8.26476C10.9928 8.26476 12.0446 9.47237 12.0223 10.9434C11.9999 12.4144 10.9887 13.6116 9.6817 13.6116ZM18.3199 13.6116C17.0361 13.6116 15.9807 12.4144 15.9807 10.9434C15.9807 9.47237 17.0025 8.26476 18.3199 8.26476C19.6372 8.26476 20.6807 9.47237 20.6584 10.9434C20.636 12.4144 19.6269 13.6116 18.3199 13.6116Z" />
        </svg>
      </Link>

      <div className="relative z-10 flex w-full max-w-[784px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl">
        <form onSubmit={login} className="flex-1 p-8">
          <h1 className="text-center text-[24px] font-bold text-dc-header">Welcome back!</h1>
          <p className="mt-2 text-center text-[16px] text-dc-muted">
            We&apos;re so excited to see you again!
          </p>
          {error ? <p className="mt-4 text-center text-[14px] text-dc-red">{error}</p> : null}
          <label className="mt-5 block text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Email <span className="text-dc-red">*</span>
          </label>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
          />
          <label className="mt-5 block text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Password <span className="text-dc-red">*</span>
          </label>
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="mt-5 h-11 w-full rounded-[3px] bg-dc-blurple text-[16px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
          >
            {loading ? "Logging in…" : "Log In"}
          </button>
          <p className="mt-3 text-[14px] text-dc-muted">
            Need an account?{" "}
            <Link href="/register" className="text-dc-link hover:underline">
              Register
            </Link>
          </p>
        </form>

        <div className="hidden w-[300px] shrink-0 flex-col items-center justify-center border-l border-black/20 p-8 sm:flex">
          <div className="flex h-[176px] w-[176px] items-center justify-center rounded-[4px] bg-white p-3">
            <div className="grid h-full w-full grid-cols-5 grid-rows-5 gap-1 bg-white">
              {Array.from({ length: 25 }).map((_, i) => (
                <div
                  key={i}
                  className={`${[0, 4, 6, 8, 12, 16, 18, 20, 24].includes(i) ? "bg-[#5865f2]" : "bg-[#1e1f22]"}`}
                />
              ))}
            </div>
          </div>
          <h2 className="mt-6 text-center text-[24px] font-bold text-dc-header">Log in with QR Code</h2>
          <p className="mt-2 text-center text-[14px] leading-5 text-dc-muted">
            QR login ships in a later phase. Use email for now.
          </p>
        </div>
      </div>
    </div>
  );
}

export function LoginForm() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#5865f2]" />}>
      <LoginFormInner />
    </Suspense>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    const result = await postJson<{
      user_id: string;
      email_confirmation_required: boolean;
      session: { user_id: string } | null;
    }>("/api/v1/auth/register", {
      email,
      password,
      username: username.toLowerCase(),
      display_name: displayName,
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (result.data.email_confirmation_required) {
      setInfo("Check your email to confirm your account, then log in.");
      return;
    }
    router.push("/channels/@me");
    router.refresh();
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#1a1a2e] via-[#404eed] to-[#6a35d1] px-4">
      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-[480px] rounded-[8px] bg-[#313338] p-8 shadow-2xl"
      >
        <h1 className="text-center text-[24px] font-bold text-dc-header">Create an account</h1>
        {error ? <p className="mt-4 text-center text-[14px] text-dc-red">{error}</p> : null}
        {info ? <p className="mt-4 text-center text-[14px] text-dc-green">{info}</p> : null}
        <label className="mt-5 block text-[12px] font-bold text-dc-muted uppercase">Email</label>
        <input
          required
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">Display Name</label>
        <input
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">Username</label>
        <input
          required
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          pattern="[a-z0-9_]{2,32}"
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">Password</label>
        <input
          required
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-6 h-11 w-full rounded-[3px] bg-dc-blurple text-[16px] font-medium text-white hover:bg-dc-blurple-hover disabled:opacity-60"
        >
          {loading ? "Creating…" : "Continue"}
        </button>
        <p className="mt-3 text-[14px] text-dc-muted">
          Already have an account?{" "}
          <Link href="/login" className="text-dc-link hover:underline">
            Log In
          </Link>
        </p>
      </form>
    </div>
  );
}
