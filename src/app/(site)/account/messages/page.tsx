import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { submitUserSupportMessageAction } from "@/app/actions/support";

export default async function AccountMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/account/messages");
  }
  const { err } = await searchParams;
  const userId = session.user.id;

  const messages = await prisma.supportMessage.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  const errText = err
    ? (() => {
        try {
          return decodeURIComponent(err);
        } catch {
          return err;
        }
      })()
    : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-xl font-semibold text-zinc-900">客服消息</h1>
      <p className="mt-1 text-sm text-zinc-500">
        向商家留言，工作人员会在后台回复您。
      </p>

      {errText ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {errText}
        </p>
      ) : null}

      <ul className="mt-8 max-h-[24rem] space-y-3 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
        {messages.length === 0 ? (
          <li className="text-sm text-zinc-500">暂无消息，请在下方发送第一条。</li>
        ) : (
          messages.map((m) => (
            <li
              key={m.id}
              className={`rounded-lg px-3 py-2 text-sm ${
                m.fromAdmin
                  ? "mr-8 border border-emerald-200 bg-emerald-50 text-emerald-950"
                  : "ml-8 border border-zinc-200 bg-white text-zinc-800"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className="mt-1 text-[10px] text-zinc-400">
                {m.fromAdmin ? "客服" : "我"} ·{" "}
                {new Date(m.createdAt).toLocaleString("zh-CN")}
              </p>
            </li>
          ))
        )}
      </ul>

      <form action={submitUserSupportMessageAction} className="mt-6 space-y-3">
        <textarea
          name="body"
          required
          rows={4}
          maxLength={4000}
          placeholder="描述您的问题或需求…"
          className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="w-full rounded-full bg-zinc-900 py-3 text-sm font-medium text-white"
        >
          发送
        </button>
      </form>
    </div>
  );
}
