"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { login, register } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const result =
        mode === "login"
          ? await login({ username, password })
          : await register({ username, email, password });

      setToken(result.access_token);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // One click demo: registers a throwaway account with random credentials and signs in.
  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      const id = Math.random().toString(36).slice(2, 10);
      const result = await register({
        username: `demo${id}`,
        email: `demo${id}@example.com`,
        password: `demo-pass-${id}`,
      });
      setToken(result.access_token);
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the demo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-md rounded-3xl bg-card p-8 shadow-soft">
        {/* Header */}
        <p className="text-sm font-medium text-mute">Document Intelligence</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-mute">
          {mode === "login"
            ? "Sign in to access your documents."
            : "Register to start uploading and querying PDFs."}
        </p>

        <button
          type="button"
          onClick={handleDemo}
          disabled={loading}
          className="mt-5 w-full rounded-xl bg-accent py-3 text-sm font-semibold text-onacc transition hover:brightness-110 disabled:opacity-50"
        >
          Try the demo instantly (no signup)
        </button>
        <p className="mt-2 text-center text-xs text-mute">or sign in with your own account below</p>

        {/* Toggle */}
        <div className="mt-6 flex rounded-xl bg-bg2 p-1">
          <button
            type="button"
            onClick={() => { setMode("login"); setError(null); }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "login" ? "bg-card shadow-sm text-ink" : "text-mute hover:text-ink"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setError(null); }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium transition ${
              mode === "register" ? "bg-card shadow-sm text-ink" : "text-mute hover:text-ink"
            }`}
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line px-4 py-2.5 text-sm text-ink outline-none ring-0 transition focus:border-accent focus:ring-2 focus:ring-accent/30"
              placeholder="yourname"
              autoComplete="username"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-sm font-medium text-ink">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line px-4 py-2.5 text-sm text-ink outline-none ring-0 transition focus:border-accent focus:ring-2 focus:ring-accent/30"
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line px-4 py-2.5 text-sm text-ink outline-none ring-0 transition focus:border-accent focus:ring-2 focus:ring-accent/30"
              placeholder="••••••••"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </div>

          {error && (
            <p className="rounded-xl bg-bad/10 px-4 py-2.5 text-sm text-bad">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-onacc transition hover:brightness-110 disabled:opacity-50"
          >
            {loading
              ? mode === "login" ? "Signing in…" : "Creating account…"
              : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
