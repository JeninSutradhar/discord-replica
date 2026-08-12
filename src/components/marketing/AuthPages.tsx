import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { setSession } from "@/lib/session";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    setSession();
    navigate({ to: "/channels/$serverId", params: { serverId: "@me" } });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#5865f2] px-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1a1a2e] via-[#404eed] to-[#6a35d1]" />
      <div className="pointer-events-none absolute inset-0 opacity-40">
        {[...Array(12)].map((_, i) => (
          <span
            key={i}
            className="absolute text-white"
            style={{
              left: `${(i * 17) % 100}%`,
              top: `${(i * 23) % 100}%`,
              fontSize: i % 2 ? 10 : 16,
            }}
          >
            ✦
          </span>
        ))}
      </div>

      <Link to="/" className="absolute top-6 left-6 z-10 text-white">
        <svg viewBox="0 0 28 20" className="h-6 w-8 fill-white">
          <path d="M23.0212 1.67671C21.3107 0.879656 19.5079 0.318965 17.6584 0C17.4062 0.461838 17.1749 0.934918 16.9708 1.4184C15.003 1.12145 12.9974 1.12145 11.0283 1.4184C10.819 0.934918 10.5936 0.461838 10.3369 0C8.48454 0.318965 6.68105 0.882696 4.96961 1.68537C1.56784 6.77135 0.649832 11.7313 1.11244 16.615C3.10102 18.1207 5.32363 19.2691 7.68979 20C8.22255 19.2751 8.69335 18.5087 9.09693 17.7113C8.34122 17.4258 7.6116 17.0722 6.91695 16.6557C7.10093 16.5209 7.28001 16.3838 7.4534 16.2467C11.5286 18.1994 16.2612 18.1994 20.3382 16.2467C20.5152 16.3948 20.6934 16.5319 20.8737 16.6557C20.1782 17.0729 19.4468 17.4278 18.6902 17.7145C19.0938 18.5085 19.5641 19.2752 20.0951 20C22.4643 19.2721 24.6889 18.1247 26.6778 16.6194C27.2203 10.9591 25.7612 6.04572 23.0212 1.67671ZM9.6817 13.6116C8.39942 13.6116 7.34065 12.4144 7.34065 10.9434C7.34065 9.47237 8.36248 8.26476 9.67765 8.26476C10.9928 8.26476 12.0446 9.47237 12.0223 10.9434C11.9999 12.4144 10.9887 13.6116 9.6817 13.6116ZM18.3199 13.6116C17.0361 13.6116 15.9807 12.4144 15.9807 10.9434C15.9807 9.47237 17.0025 8.26476 18.3199 8.26476C19.6372 8.26476 20.6807 9.47237 20.6584 10.9434C20.636 12.4144 19.6269 13.6116 18.3199 13.6116Z" />
        </svg>
      </Link>

      <div className="relative z-10 flex w-full max-w-[784px] overflow-hidden rounded-[8px] bg-[#313338] shadow-2xl">
        <form onSubmit={login} className="flex-1 p-8">
          <h1 className="text-center text-[24px] font-bold text-dc-header">Welcome back!</h1>
          <p className="mt-2 text-center text-[16px] text-dc-muted">
            We&apos;re so excited to see you again!
          </p>
          <label className="mt-5 block text-[12px] font-bold tracking-wide text-dc-muted uppercase">
            Email or Phone Number <span className="text-dc-red">*</span>
          </label>
          <input
            required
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-[16px] text-dc-normal outline-none"
          />
          <button type="button" className="mt-1 text-[14px] text-dc-link hover:underline">
            Forgot your password?
          </button>
          <button
            type="submit"
            className="mt-5 h-11 w-full rounded-[3px] bg-dc-blurple text-[16px] font-medium text-white hover:bg-dc-blurple-hover"
          >
            Log In
          </button>
          <p className="mt-3 text-[14px] text-dc-muted">
            Need an account?{" "}
            <Link to="/register" className="text-dc-link hover:underline">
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
          <h2 className="mt-6 text-center text-[24px] font-bold text-dc-header">
            Log in with QR Code
          </h2>
          <p className="mt-2 text-center text-[14px] leading-5 text-dc-muted">
            Scan this with the Discord mobile app to log in instantly.
          </p>
          <button type="button" className="mt-4 text-[14px] text-dc-link hover:underline">
            Or, sign in with passkey
          </button>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSession();
    navigate({ to: "/channels/$serverId", params: { serverId: "@me" } });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#1a1a2e] via-[#404eed] to-[#6a35d1] px-4">
      <form
        onSubmit={submit}
        className="relative z-10 w-full max-w-[480px] rounded-[8px] bg-[#313338] p-8 shadow-2xl"
      >
        <h1 className="text-center text-[24px] font-bold text-dc-header">Create an account</h1>
        <label className="mt-5 block text-[12px] font-bold text-dc-muted uppercase">Email</label>
        <input required className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none" />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">
          Display Name
        </label>
        <input required className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none" />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">Username</label>
        <input required className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none" />
        <label className="mt-4 block text-[12px] font-bold text-dc-muted uppercase">Password</label>
        <input
          required
          type="password"
          className="mt-2 h-10 w-full rounded-[4px] bg-[#1e1f22] px-3 text-dc-normal outline-none"
        />
        <button
          type="submit"
          className="mt-6 h-11 w-full rounded-[3px] bg-dc-blurple text-[16px] font-medium text-white hover:bg-dc-blurple-hover"
        >
          Continue
        </button>
        <p className="mt-3 text-[14px] text-dc-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-dc-link hover:underline">
            Log In
          </Link>
        </p>
      </form>
    </div>
  );
}
