"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { PUBLIC_ADMIN_LOGIN_PATH, PUBLIC_ADMIN_PATH } from "@/lib/admin-path-client";

export function AdminTopNav() {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-zinc-200 bg-white px-4 py-3 text-sm font-medium text-zinc-800">
      <Link href={PUBLIC_ADMIN_PATH} className="hover:text-zinc-950">
        概览
      </Link>
      <Link href={`${PUBLIC_ADMIN_PATH}/patterns`} className="hover:text-zinc-950">
        花型
      </Link>
      <Link href={`${PUBLIC_ADMIN_PATH}/analytics`} className="hover:text-zinc-950">
        统计
      </Link>
      <Link href="/" className="ml-auto text-zinc-500 hover:text-zinc-800">
        前台
      </Link>
      <button
        type="button"
        onClick={() => signOut({ callbackUrl: PUBLIC_ADMIN_LOGIN_PATH })}
        className="text-zinc-500 hover:text-red-600"
      >
        退出
      </button>
    </header>
  );
}
