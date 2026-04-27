export default function SiteLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="h-8 w-40 animate-pulse rounded bg-zinc-200" />
      <div className="mt-6 h-[360px] animate-pulse rounded-2xl bg-zinc-200" />
      <div className="mt-6 grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-16 animate-pulse rounded-xl bg-zinc-200" />
        ))}
      </div>
    </div>
  );
}
