import { prisma } from "@/lib/db";

export default async function AdminDashboardPage() {
  const since = new Date();
  since.setDate(since.getDate() - 7);

  const [pageViews, distinctVisitors, topPatterns, patternSelects] = await Promise.all([
    prisma.pageView.count({ where: { createdAt: { gte: since } } }),
    prisma.pageView.findMany({
      where: { createdAt: { gte: since }, visitorId: { not: null } },
      select: { visitorId: true },
      distinct: ["visitorId"],
    }),
    prisma.patternEvent.groupBy({
      by: ["patternId"],
      where: { createdAt: { gte: since }, type: "SELECT" },
      _count: { patternId: true },
      orderBy: { _count: { patternId: "desc" } },
      take: 6,
    }),
    prisma.patternEvent.count({
      where: { createdAt: { gte: since }, type: "SELECT" },
    }),
  ]);

  const patternIds = topPatterns.map((t) => t.patternId);
  const patterns = await prisma.pattern.findMany({
    where: { id: { in: patternIds } },
  });
  const nameById = Object.fromEntries(patterns.map((p) => [p.id, p.name]));

  return (
    <div>
      <h1 className="text-xl font-semibold text-zinc-900">数据概览</h1>
      <p className="mt-1 text-sm text-zinc-500">最近 7 天</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="页面浏览 (PV)" value={String(pageViews)} />
        <StatCard
          label="访客 (UV 估计)"
          value={String(distinctVisitors.length)}
        />
        <StatCard label="花型点击" value={String(patternSelects)} />
      </div>

      <div className="mt-10">
        <h2 className="text-sm font-semibold text-zinc-800">花型点击</h2>
        <p className="text-xs text-zinc-500">
          SELECT 事件共 {patternSelects} 次
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {topPatterns.length === 0 ? (
            <li className="text-zinc-500">暂无数据</li>
          ) : (
            topPatterns.map((t) => (
              <li
                key={t.patternId}
                className="flex justify-between rounded-lg bg-white px-3 py-2 shadow-sm"
              >
                <span>{nameById[t.patternId] ?? t.patternId}</span>
                <span className="text-zinc-500">{t._count.patternId} 次</span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
