"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

const formDefaults = {
  email: "",
  password: "",
};

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [form, setForm] = useState(formDefaults);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, router, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        });
        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
        });
        if (error) {
          throw error;
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-indigo-100 via-white to-slate-100 px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/60 bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
            CipherChat
          </p>
          <h1 className="text-2xl font-semibold text-zinc-900">
            {mode === "login" ? "Sign in" : "Create account"}
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Keys are generated automatically on your first login.
          </p>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm">
            <span className="text-zinc-600">Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, email: event.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600">Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, password: event.target.value }))
              }
              className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </label>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting
              ? "Processing..."
              : mode === "login"
              ? "Sign in"
              : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-600">
          {mode === "login" ? "New to CipherChat?" : "Already protected?"}{" "}
          <button
            type="button"
            onClick={() =>
              setMode((prev) => (prev === "login" ? "register" : "login"))
            }
            className="font-semibold text-indigo-600"
          >
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
