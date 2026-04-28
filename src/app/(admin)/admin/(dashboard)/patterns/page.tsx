import { prisma } from "@/lib/db";
import { getPatternRenderMetaMap } from "@/lib/pattern-render-meta";
import { PhotoGenerateCropForm } from "@/components/admin/PhotoGenerateCropForm";
import { PatternImageReplaceButton } from "@/components/admin/PatternImageReplaceButton";
import Link from "next/link";
import {
  auditPatternAssetsAction,
  uploadPatternAction,
  deletePatternFormAction,
  ensureDefaultProductAction,
} from "@/app/actions/admin";

export default async function AdminPatternsPage({
  searchParams,
}: {
  searchParams: Promise<{ err?: string }>;
}) {
  const { err } = await searchParams;
  const errText = err
    ? (() => {
        try {
          return decodeURIComponent(err);
        } catch {
          return err;
        }
      })()
    : null;
  const [products, patterns] = await Promise.all([
    prisma.product.findMany({ orderBy: { name: "asc" } }),
    prisma.pattern.findMany({
      orderBy: [{ productId: "asc" }, { sortOrder: "asc" }],
      include: { product: true, skus: true },
    }),
  ]);

  const defaultProductId = products[0]?.id ?? "";
  const renderMetaMap = await getPatternRenderMetaMap(patterns.map((p) => p.id));

  return (
    <div>
      <h1 className="text-xl font-semibold text-zinc-900">花型管理</h1>
      <p className="mt-1 text-sm text-zinc-500">
        上传到本地 public/uploads；生产可换 S3 预签名（见 lib/storage）。
      </p>
      <form action={auditPatternAssetsAction} className="mt-3">
        <button
          type="submit"
          className="rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
        >
          素材体检并自动修复
        </button>
      </form>

      {errText ? (
        <p className="mt-4 rounded-lg border border-zinc-200 bg-amber-50/90 px-3 py-2 text-sm text-amber-950">
          {errText}
        </p>
      ) : null}

      <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-800">
          第一步：上传实拍图并生成预览
        </h2>
        {products.length === 0 ? (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p>当前没有可选商品，无法生成花型预览。</p>
            <form action={ensureDefaultProductAction} className="mt-2">
              <button
                type="submit"
                className="rounded border border-amber-300 bg-white px-2 py-1 text-xs text-amber-900 hover:bg-amber-100"
              >
                一键创建默认商品
              </button>
            </form>
          </div>
        ) : null}
        <PhotoGenerateCropForm
          products={products.map((p) => ({ id: p.id, name: p.name }))}
          defaultProductId={defaultProductId}
        />
      </section>

      <details className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-zinc-800">
          备用：手工上传花型
        </summary>
        <form action={uploadPatternAction} className="mt-4 space-y-4">
          <div>
            <label className="text-sm text-zinc-700">所属商品</label>
            <select
              name="productId"
              required
              defaultValue={defaultProductId}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-zinc-700">花型名称</label>
            <input
              name="name"
              required
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-700">
              花型显示比例（默认 1，建议 0.8 ~ 1.4）
            </label>
            <input
              name="renderScale"
              type="number"
              min={0.4}
              max={2}
              step="0.01"
              defaultValue={1}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-700">平面图（≤20MB）</label>
            <input
              name="file"
              type="file"
              accept="image/*"
              required
              className="mt-1 block w-full text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-zinc-700">实物图（必填，≤20MB）</label>
            <input
              name="realFile"
              type="file"
              accept="image/*"
              required
              className="mt-1 block w-full text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white"
          >
            上传并发布
          </button>
        </form>
      </details>

      <section className="mt-10">
        <h2 className="text-sm font-semibold text-zinc-800">已有花型</h2>
        <ul className="mt-3 space-y-3">
          {patterns.map((p) => {
            const realImageUrl = renderMetaMap[p.id]?.realImageUrl || "";
            return (
              <li
                key={p.id}
                className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex shrink-0 gap-2">
                      <PatternImageReplaceButton
                        patternId={p.id}
                        kind="pattern"
                        src={p.thumbUrl || p.imageUrl}
                        alt={`${p.name} 花型图`}
                      />
                      <PatternImageReplaceButton
                        patternId={p.id}
                        kind="real"
                        src={realImageUrl}
                        alt={`${p.name} 实物图`}
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="max-w-[20rem] truncate font-medium text-zinc-900"
                        title={p.name}
                      >
                        {p.name}
                      </p>
                      <p className="text-zinc-500">{p.product.name}</p>
                    </div>
                    <p className="mt-1 font-mono text-xs text-zinc-400">
                      {p.imageUrl}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/patterns/${p.id}/render`}
                      className="rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs text-teal-800 hover:bg-teal-100"
                    >
                      渲染编辑
                    </Link>
                    <form action={deletePatternFormAction}>
                      <input type="hidden" name="patternId" value={p.id} />
                      <button
                        type="submit"
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        删除
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
