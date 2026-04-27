"use client";

import { useRef } from "react";
import { updatePatternImageFileAction } from "@/app/actions/admin";

type PatternImageReplaceButtonProps = {
  patternId: string;
  kind: "pattern" | "real";
  src?: string;
  alt: string;
};

export function PatternImageReplaceButton({
  patternId,
  kind,
  src,
  alt,
}: PatternImageReplaceButtonProps) {
  const formRef = useRef<HTMLFormElement>(null);
  // 与当前上传链路的稳定阈值保持一致，避免请求体被截断导致 Unexpected end of form。
  const MAX_BYTES = 10 * 1024 * 1024;

  return (
    <form ref={formRef} action={updatePatternImageFileAction}>
      <input type="hidden" name="patternId" value={patternId} />
      <input type="hidden" name="kind" value={kind} />
      <label className="group relative block h-14 w-14 cursor-pointer overflow-hidden rounded">
        <input
          name="file"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (!f) return;
            if (f.size > MAX_BYTES) {
              e.currentTarget.value = "";
              window.alert("图片不能超过 10MB");
              return;
            }
            formRef.current?.requestSubmit();
          }}
        />
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="h-14 w-14 object-cover" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center bg-zinc-100 text-[10px] text-zinc-400">
            无图片
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-center bg-black/35 text-[10px] text-white group-hover:flex">
          点击更换
        </div>
      </label>
    </form>
  );
}
