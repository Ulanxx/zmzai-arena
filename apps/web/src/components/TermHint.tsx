"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { glossaryTerm } from "@/data/learn";

// 情境化术语提示:指标旁的「?」。浮层用 portal + fixed 定位,不受表格 overflow 裁剪。
// 数据源与学堂 glossary 单源;点击「深入了解」直达学堂对应篇章。
export function TermHint({ termKey }: { termKey: string }) {
  const g = glossaryTerm(termKey);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number; above: boolean } | null>(null);
  const open = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const above = rect.top > 200;
    setPos({
      x: Math.min(Math.max(rect.left + rect.width / 2, 150), window.innerWidth - 150),
      y: above ? rect.top : rect.bottom,
      above,
    });
  };

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const dismiss = (event: Event) => {
      const target = event.target as Node;
      if (!trigger.current?.contains(target) && !panel.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  if (!g) return null;
  const openNow = pos !== null;

  return (
    <>
      <button
        id={`termhint-${termKey}`}
        type="button"
        aria-label={`${g.term}是什么`}
        ref={trigger}
        aria-expanded={openNow}
        onClick={(event) => {
          event.stopPropagation();
          if (openNow) setPos(null);
          else open();
        }}
        className={`inline-flex h-[15px] w-[15px] flex-none items-center justify-center rounded-full border border-line text-[10px] font-bold leading-none text-ink-3 transition-colors hover:border-accent hover:text-accent ${
          openNow ? "border-accent text-accent" : ""
        }`}
      >
        ?
      </button>
      {openNow &&
        createPortal(
          <div
            ref={panel}
            className="fixed z-[80] w-[280px] rounded border border-line bg-surface p-3 shadow-lg"
            style={{ left: pos.x, top: pos.y, translate: pos.above ? "-50% -100%" : "-50% 0" }}
            role="region"
            aria-label={g.term}
          >
            <div className="text-[13px] font-bold text-ink">{g.term}</div>
            <div className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{g.short}</div>
            {g.article && (
              <Link
                href={`/learn/${g.article}`}
                className="mt-2 inline-block text-[12px] font-semibold text-accent hover:underline"
                onClick={() => setPos(null)}
              >
                深入了解 → 学堂
              </Link>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
