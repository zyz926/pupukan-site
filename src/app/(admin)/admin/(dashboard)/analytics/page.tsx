import { prisma } from "@/lib/db";

export default async function AdminAnalyticsPage() {
  const days = 30;
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  const events = await prisma.patternEvent.findMany({
    where: { createdAt: { gte: start, lte: end } },
    select: {
      createdAt: true,
      type: true,
    },
  });

  const dayKeys: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    dayKeys.push(d.toISOString().slice(0, 10));
  }

  const selectByDay: Record<string, number> = Object.fromEntries(
    dayKeys.map((k) => [k, 0]),
  );
  const addToCartByDay: Record<string, number> = Object.fromEntries(
    dayKeys.map((k) => [k, 0]),
  );

  let totalSelect = 0;
  let totalAddToCart = 0;

  for (const e of events) {
    const key = e.createdAt.toISOString().slice(0, 10);
    if (e.type === "SELECT") {
      totalSelect += 1;
      if (selectByDay[key] !== undefined) selectByDay[key] += 1;
    }
    if (e.type === "ADD_TO_CART") {
      totalAddToCart += 1;
      if (addToCartByDay[key] !== undefined) addToCartByDay[key] += 1;
    }
  }

  const maxSelect = Math.max(...Object.values(selectByDay), 1);
  const maxAddToCart = Math.max(...Object.values(addToCartByDay), 1);

  return (
    <div>
      <h1 className="text-xl font-semibold text-zinc-900">行为统计</h1>
      <p className="mt-1 text-sm text-zinc-500">最近 {days} 天花型互动趋势</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500">花型选择次数</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">{totalSelect}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500">加购事件次数</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">{totalAddToCart}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500">总事件数</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-900">{events.length}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-sm font-semibold text-zinc-800">每日花型选择</h2>
        <div className="mt-4 flex h-52 items-end gap-0.5 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-4 pb-8 shadow-sm">
          {dayKeys.map((k) => {
            const count = selectByDay[k] ?? 0;
            const h = maxSelect > 0 ? Math.max(4, (count / maxSelect) * 100) : 0;
            return (
              <div
                key={k}
                title={`${k} ${count} 次`}
                className="flex min-w-[8px] flex-1 flex-col items-center justify-end"
              >
                <div
                  className="w-full min-w-[6px] max-w-[14px] rounded-t bg-emerald-600/90"
                  style={{ height: `${h}%` }}
                />
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs text-zinc-400">
          横轴为日期（左旧右新），悬停柱条可看当日次数
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-semibold text-zinc-800">每日加购事件</h2>
        <div className="mt-4 flex h-40 items-end gap-0.5 overflow-x-auto rounded-xl border border-zinc-200 bg-white p-4 pb-8 shadow-sm">
          {dayKeys.map((k) => {
            const n = addToCartByDay[k] ?? 0;
            const h =
              maxAddToCart > 0 ? Math.max(4, (n / maxAddToCart) * 100) : 0;
            return (
              <div
                key={k}
                title={`${k} ${n} 单`}
                className="flex min-w-[8px] flex-1 flex-col items-center justify-end"
              >
                <div
                  className="w-full min-w-[6px] max-w-[14px] rounded-t bg-zinc-700/85"
                  style={{ height: `${h}%` }}
                />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
