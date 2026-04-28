import Link from "next/link";

export async function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200/90 bg-[#faf9f6]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-4 text-sm font-medium text-stone-800 sm:gap-6">
          <Link href="/" className="transition hover:text-teal-900">
            首页
          </Link>
        </nav>
      </div>
    </header>
  );
}
