"use client";

import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function SiteLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setPending(true);
    const fd = new FormData(e.currentTarget);
    const account = String(fd.get("account") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    const callbackUrl = searchParams.get("callbackUrl") || "/";
    const res = await signIn("credentials", {
      account,
      email: account,
      password,
      loginIntent: "site",
      redirect: false,
    });
    if (res?.error) {
      setError("账号或密码错误，请重试。");
      setPending(false);
      return;
    }
    router.push(callbackUrl.startsWith("/") ? callbackUrl : "/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-center text-lg font-semibold text-zinc-900">
        账号登录
      </h1>
      <p className="mt-2 text-center text-sm text-zinc-500">
        登录后可查看消息与个人内容
      </p>
      {error ? (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="text-sm font-medium text-zinc-700">账号（邮箱）</label>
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
          disabled={pending}
          className="w-full rounded-full bg-zinc-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "登录中..." : "登录"}
        </button>
      </form>
    </div>
  );
}
