import Link from "next/link";
import { agents, marketMeta } from "@/data/agents";
import { MarketPanels } from "./MarketPanels";
import { Leaderboard } from "@/components/Leaderboard";
import { LandingFaq } from "./LandingFaq";

// 首页只传递榜单和速览需要的档案字段，行情与仿真引擎留在服务端。
const profiles = agents.map(a => ({
  id: a.id,
  name: a.name,
  emoji: a.emoji,
  market: a.market,
  creator: a.creator,
  style: a.style,
  simDays: a.simDays,
  days: a.days,
  totalReturn: a.totalReturn,
  sharpe: a.sharpe,
  maxDD: a.maxDD,
  riskScore: a.riskScore,
  robustness: { stabilityScore: a.robustness.stabilityScore },
  positions: a.positions.map(p => ({ name: p.name })),
  log: a.log.slice(-1).map(d => ({ text: d.text })),
  nav: a.nav,
  cfg: a.cfg,
}));

export function Landing() {
  return (
    <div className="pt-5 sm:pt-7">
      <Leaderboard profiles={profiles} lastTradeDate={marketMeta.lastTradeDate} />

      <div className="mt-7 grid gap-2">
        <MarketPanels />
        <details className="border border-line bg-surface px-4">
          <summary className="py-4 text-sm font-bold">策略风格与验证方法</summary>
          <div className="grid gap-4 border-t border-line py-5 md:grid-cols-2">
            <div className="text-[13px] leading-7 text-ink-2">
              <p>策略每天只能读取截至当日的行情。模拟成交计入手续费、滑点和涨跌停限制。进入完整档案可查看风控规则、决策日志、SHA-256 存证和多组行情下的稳健度。</p>
              <div className="mt-4 flex gap-5 font-semibold text-ink">
                <Link href="/learn" className="hover:underline">了解指标 →</Link>
                <Link prefetch={false} href="/create" className="hover:underline">创建交易员 →</Link>
              </div>
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              {agents.map(a => (
                <Link prefetch={false} key={a.id} href={`/agents/${a.id}`} className="flex justify-between gap-2 border-b border-line py-2 text-xs hover:bg-highlight">
                  <b>{a.name}</b><span className="text-ink-3">{a.persona} · {a.style}</span>
                </Link>
              ))}
            </div>
          </div>
        </details>
        <details className="border border-line bg-surface px-4">
          <summary className="py-4 text-sm font-bold">常见问题</summary>
          <div className="pb-4"><LandingFaq /></div>
        </details>
      </div>
    </div>
  );
}
