"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PUBLIC_ADMIN_PATH } from "@/lib/admin-path-client";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const account = String(fd.get("account") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const res = await signIn("credentials", {
      account,
      email: account,
      password,
      loginIntent: "admin",
      redirect: false,
    });
    if (res?.error) {
      setError("账号或密码错误");
      return;
    }
    const cb = searchParams.get("callbackUrl") || PUBLIC_ADMIN_PATH;
    router.push(cb.startsWith("/") ? cb : PUBLIC_ADMIN_PATH);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-100 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-center text-lg font-semibold text-zinc-900">
          后台管理界面
        </h1>
        {error ? (
          <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-zinc-700">账号</label>
            <input
              name="account"
              type="text"
              required
              autoComplete="username"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-zinc-700">密码</label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-zinc-900 py-2.5 text-sm font-medium text-white"
          >
            登录
          </button>
        </form>
      </div>
    </div>
  );
}
