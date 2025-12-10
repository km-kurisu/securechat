"use client";

import { useEffect, useReducer, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../hooks/useAuth";
import { supabase } from "../../lib/supabase";

const formDefaults = {
  email: "",
  password: "",
};

type LoginMode = "login" | "register";

type LoginState = {
  status: "editing" | "submitting" | "success";
  mode: LoginMode;
  error: string | null;
};

type LoginEvent =
  | { type: "SUBMIT" }
  | { type: "SUCCESS" }
  | { type: "FAIL"; error: string }
  | { type: "TOGGLE_MODE" }
  | { type: "EDITING" };

const initialLoginState: LoginState = {
  status: "editing",
  mode: "login",
  error: null,
};

const loginReducer = (state: LoginState, event: LoginEvent): LoginState => {
  switch (event.type) {
    case "SUBMIT":
      if (state.status === "submitting") {
        return state;
      }
      return { ...state, status: "submitting", error: null };
    case "SUCCESS":
      return { ...state, status: "success", error: null };
    case "FAIL":
      return { ...state, status: "editing", error: event.error };
    case "TOGGLE_MODE":
      return {
        status: "editing",
        mode: state.mode === "login" ? "register" : "login",
        error: null,
      };
    case "EDITING":
      if (!state.error) {
        return state;
      }
      return { ...state, error: null };
    default:
      return state;
  }
};

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [form, setForm] = useState(formDefaults);
  const [loginState, dispatch] = useReducer(loginReducer, initialLoginState);

  useEffect(() => {
    if (!loading && user) {
      router.replace("/");
    }
  }, [loading, router, user]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    dispatch({ type: "SUBMIT" });
    try {
      if (loginState.mode === "login") {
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
      dispatch({ type: "SUCCESS" });
    } catch (err) {
      dispatch({ type: "FAIL", error: (err as Error).message });
    }
  };

  const isSubmitting = loginState.status === "submitting";
  const isLogin = loginState.mode === "login";

  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-indigo-100 via-white to-slate-100 px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/60 bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <p className="text-sm font-medium uppercase tracking-wide text-indigo-600">
            CipherChat
          </p>
          <h1 className="text-2xl font-semibold text-zinc-900">
            {isLogin ? "Sign in" : "Create account"}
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
                setForm((prev) => {
                  dispatch({ type: "EDITING" });
                  return { ...prev, email: event.target.value };
                })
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
                setForm((prev) => {
                  dispatch({ type: "EDITING" });
                  return { ...prev, password: event.target.value };
                })
              }
              className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              required
            />
          </label>
          {loginState.error && (
            <p className="text-sm text-rose-600">{loginState.error}</p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {isSubmitting ? "Processing..." : isLogin ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-600">
          {isLogin ? "New to CipherChat?" : "Already protected?"}{" "}
          <button
            type="button"
            onClick={() => dispatch({ type: "TOGGLE_MODE" })}
            className="font-semibold text-indigo-600"
          >
            {isLogin ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
