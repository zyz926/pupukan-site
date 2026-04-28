"use client";

const icpBeian =
  process.env.NEXT_PUBLIC_ICP_BEIAN?.trim() || "苏ICP备2026022873号-1";
const icpLink =
  process.env.NEXT_PUBLIC_ICP_LINK?.trim() || "https://beian.miit.gov.cn/";
const gonganBeian =
  process.env.NEXT_PUBLIC_GA_BEIAN?.trim() || "苏公网安备32068402321046号";
const gonganLink =
  process.env.NEXT_PUBLIC_GA_LINK?.trim() ||
  "https://beian.mps.gov.cn/#/query/webSearch?code=32068402321046";

export function SiteBeianFooter() {
  if (!icpBeian && !gonganBeian) return null;

  return (
    <footer className="border-t border-stone-200/80 bg-white/70 px-4 py-3 text-center text-xs text-stone-500 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {icpBeian ? (
          <a
            href={icpLink}
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-stone-700 hover:underline"
          >
            {icpBeian}
          </a>
        ) : null}
        {icpBeian && gonganBeian ? <span aria-hidden>|</span> : null}
        {gonganBeian ? (
          gonganLink ? (
            <a
              href={gonganLink}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-stone-700 hover:underline"
            >
              {gonganBeian}
            </a>
          ) : (
            <span>{gonganBeian}</span>
          )
        ) : null}
      </div>
    </footer>
  );
}
