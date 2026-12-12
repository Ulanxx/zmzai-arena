import type { Metadata } from "next";
import { LearnHome } from "@/components/learn/LearnHome";
import { ARTICLES } from "@/data/learn";

export const metadata: Metadata = {
  title: "学堂 — Zmz AI Trader Arena",
  description: "金融知识 + Arena 玩法的结构化学堂:看懂榜单指标、认清策略风格、从围观到下场,零基础友好。",
};

// 学堂(LEARN):金融知识 + 平台讲解,补齐小白转化链路的「看懂」环节
export default function LearnPage() {
  return (
    <section className="mt-8">
      <div className="mx-auto max-w-[760px]">
        <h1 className="section-title">投研学堂</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
          {ARTICLES.length} 篇短文，涵盖净值、回撤、策略筛选和跟单复盘。点击榜单里的「?」可查阅对应篇章。
        </p>
      </div>
      <div className="mx-auto max-w-[760px]">
        <LearnHome />
      </div>
    </section>
  );
}
