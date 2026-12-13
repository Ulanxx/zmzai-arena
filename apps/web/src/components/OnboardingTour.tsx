"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ARTICLES } from "@/data/learn";

interface Step {
  title: string;
  text: string;
  selector?: string;
  href?: string;
  hrefLabel?: string;
}

const STEPS: Step[] = [
  {
    title: "欢迎来到 Arena",
    text: "先选一位交易员，查看累计收益、最近决策和期末持仓。你可以随时切换交易员。",
  },
  {
    title: "筛选交易员",
    text: "按市场筛选，或点击星标关注交易员。打开「只看关注」就能快速回到自选列表。",
    selector: "#ranking > div",
  },
  {
    title: "看懂榜单四指标",
    text: "总收益看赚了多少,最大回撤看最惨亏过多少,夏普看赚得稳不稳,风险分看风格激进还是保守。四者合看,才是一个交易员的真面目。",
    selector: ".dtbl thead",
  },
  {
    title: "对比已有结果",
    text: "在速览中点「加入对比」，可横向查看 2 至 6 位交易员的档案。进入对决后，主动开始同场回测才消耗额度。",
    selector: "[aria-label=对比清单]",
  },
  {
    title: "学堂:看懂了,再下场",
    text: `${ARTICLES.length} 篇白话百科,从净值讲到跟单复盘,读完点亮徽章。也可以先做 4 题风险匹配,看看哪位 AI 交易员适合你。`,
    href: "/learn",
    hrefLabel: "去学堂第一课 →",
  },
];

export function OnboardingTour() {
  const [step, setStep] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const close = () => setStep(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tour") === "1") {
      setStep(0);
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    const selector = step === null ? null : STEPS[step].selector;
    const target = selector && document.querySelector(selector);
    if (!target) {
      setRect(null);
      return;
    }
    target.scrollIntoView({ block: "center", behavior: "instant" });
    const measure = () => setRect(target.getBoundingClientRect());
    measure();
    window.addEventListener("scroll", measure);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useEffect(() => {
    if (step === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && step < STEPS.length - 1) setStep(step + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, close]);

  if (step === null) {
    return <button className="rounded border border-line-strong bg-surface px-3 py-1.5 font-semibold hover:bg-highlight" onClick={() => setStep(0)}>新手导览</button>;
  }
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  const cardPos: CSSProperties = rect
    ? (() => {
        const below = rect.bottom + 12;
        const flip = below + 190 > (window.innerHeight || 800);
        return {
          left: "50%",
          top: flip ? Math.max(rect.top - 12, 200) : below,
          transform: flip ? "translate(-50%, -100%)" : "translate(-50%, 0)",
        };
      })()
    : { left: "50%", top: "38%", transform: "translate(-50%, -50%)" };

  return createPortal(
    <div className="fixed inset-0 z-[90]" role="dialog" aria-label="新手导览">
      {/* 遮罩 + 高亮框 */}
      <div className="absolute inset-0 bg-ink/45" onClick={close} />
      {rect && (
        <div
          className="pointer-events-none absolute rounded-xl border-2 border-accent shadow-[0_0_0_4px_rgba(0,0,0,0.06)]"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
        />
      )}
      {/* 说明卡 */}
      <div className="absolute w-[360px] max-w-[calc(100vw-32px)] rounded-xl border border-line bg-paper p-4 shadow-xl" style={cardPos}>
        <div className="flex items-center justify-between">
          <span className="num text-[11px] tracking-[0.15em] text-ink-3">
            新手导览 {step + 1}/{STEPS.length}
          </span>
          <button onClick={close} className="text-[12px] text-ink-3 hover:text-ink">
            跳过
          </button>
        </div>
        <div className="mt-2 text-[15px] font-bold text-ink">{s.title}</div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{s.text}</p>
        {s.href && (
          <Link href={s.href} onClick={close} className="mt-2 inline-block text-[13px] font-semibold text-accent hover:underline">
            {s.hrefLabel}
          </Link>
        )}
        <div className="mt-3.5 flex items-center justify-between">
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === step ? "bg-accent" : "bg-line"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="rounded-full border border-line px-3 py-1 text-[12.5px] text-ink-2 hover:text-ink">
                上一步
              </button>
            )}
            <button
              onClick={() => (last ? close() : setStep(step + 1))}
              className="rounded-full bg-accent px-3.5 py-1 text-[12.5px] font-semibold text-accent-ink hover:opacity-90"
            >
              {last ? "开始探索" : "下一步"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
