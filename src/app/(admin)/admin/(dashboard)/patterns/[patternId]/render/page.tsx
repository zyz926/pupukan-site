import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getPatternRenderMetaMap } from "@/lib/pattern-render-meta";
import { PatternRenderEditor } from "@/components/admin/PatternRenderEditor";

export default async function AdminPatternRenderPage({
  params,
}: {
  params: Promise<{ patternId: string }>;
}) {
  const { patternId } = await params;
  const pattern = await prisma.pattern.findUnique({
    where: { id: patternId },
    include: { product: true },
  });
  if (!pattern) notFound();

  const meta = (await getPatternRenderMetaMap([patternId]))[patternId];

  return (
    <div>
      <PatternRenderEditor
        patternId={pattern.id}
        patternName={`${pattern.product.name} · ${pattern.name}`}
        imageUrl={pattern.imageUrl}
        initialMeta={meta}
      />
    </div>
  );
}
