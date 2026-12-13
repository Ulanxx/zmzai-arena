"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Icon } from "@zmzai/theme/components/icon";
import type { Agent } from "@/data/agents";
import { fmtPct } from "@/lib/format";

export type StrategyProfile = Pick<Agent,
  "id" | "name" | "emoji" | "market" | "creator" | "style" | "simDays" | "days" | "totalReturn" |
  "sharpe" | "maxDD" | "riskScore" | "nav" | "cfg"
> & {
  positions: { name: string }[];
  log: { text: string }[];
  robustness: { stabilityScore: number };
};

function Performance({ nav }: { nav: number[] }) {
  const fillId = useId();
  const [point, setPoint] = useState<number | null>(null);
  const values = nav.map((v) => (v / nav[0] - 1) * 100);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const x = (i: number) => (i / (nav.length - 1)) * 500;
  const y = (v: number) => 133 - ((v - low) / (high - low || 1)) * 126;
  const points = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <div>
      <div
        className="relative cursor-crosshair touch-pan-y"
        onPointerMove={(e) => {
          const bounds = e.currentTarget.getBoundingClientRect();
          const fraction = Math.min(1, Math.max(0, (e.clientX - bounds.left) / bounds.width));
          setPoint(Math.round(fraction * (nav.length - 1)));
        }}
        onPointerLeave={() => setPoint(null)}
      >
        <svg viewBox="0 0 500 140" preserveAspectRatio="none" className="h-36 w-full" role="img" aria-label={`累计收益曲线，最低 ${fmtPct(low)}，最高 ${fmtPct(high)}`}>
          <defs>
            <linearGradient id={fillId} x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".16" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map(i => (
            <g key={i} stroke="var(--color-line)">
              <line x1={125*i} x2={125*i} y1="0" y2="140" />
              <line x1="0" x2="500" y1={35*i} y2={35*i} />
            </g>
          ))}
          <line x1="0" x2="500" y1={y(0)} y2={y(0)} stroke="var(--color-ink-3)" strokeDasharray="3 3" />
          <polygon points={`0,140 ${points} 500,140`} fill={`url(#${fillId})`} />
          <polyline points={points} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" fill="none" />
          {point !== null && (
            <g>
              <line x1={x(point)} x2={x(point)} y1="0" y2="140" stroke="currentColor" />
              <circle cx={x(point)} cy={y(values[point])} r="5" fill="var(--color-lemon)" stroke="currentColor" />
            </g>
          )}
        </svg>
      </div>
      <div className="num mt-1 flex justify-between text-[11px] text-ink-3">
        <span>D1</span>
        <span>{point !== null ? `D${point + 1} · ${fmtPct(values[point])}` : "累计收益"}</span>
        <span>D{nav.length}</span>
      </div>
    </div>
  );
}

export function StrategyPreview({ agent, selected, full, onToggle }: {
  agent: StrategyProfile;
  selected: boolean;
  full: boolean;
  onToggle: () => void;
}) {
  const [positions, setPositions] = useState(false);
  const stats = [
    ["最大回撤", fmtPct(agent.maxDD)],
    ["夏普比率", agent.sharpe.toFixed(2)],
    ["风险分", agent.riskScore],
    ["稳健度", agent.robustness.stabilityScore],
  ];
  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link prefetch={false} href={`/agents/${agent.id}`} className="inline-flex min-w-0 items-center gap-1 text-lg font-bold hover:underline">
          <span className="truncate">{agent.name}</span><Icon name="arrow-up-right" size={17} />
        </Link>
        <span className="text-xs text-ink-3">{agent.market} · {agent.style}</span>
      </div>
      <div className="flex items-baseline gap-3">
        <strong className={`num text-[28px] leading-tight tracking-tight ${agent.totalReturn >= 0 ? "up" : "down"}`}>
          {fmtPct(agent.totalReturn)}
        </strong>
        <span className="text-xs text-ink-3">{agent.simDays ?? agent.days} 日累计收益</span>
      </div>
      {agent.nav && agent.nav.length > 1 ? (
        <Performance key={agent.id} nav={agent.nav} />
      ) : <p className="text-xs text-ink-3">这份档案未记录逐日净值。</p>}
      <dl className="grid grid-cols-2 gap-3 border-y border-line py-3">
        {stats.map(([name, value]) => (
          <div key={name}>
            <dt className="text-xs text-ink-3">{name}</dt>
            <dd className="num mt-1 text-base font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="text-[13px]">
        <h3 className="mb-1 text-xs text-ink-3">{positions ? "期末持仓" : "最近决策"}</h3>
        {positions ? agent.positions.map(p => p.name).join("、") || "空仓" : agent.log.at(-1)?.text ?? "本期没有决策"}
      </div>
      <div className="mt-auto flex items-center justify-between gap-2">
        <button aria-pressed={positions} onClick={() => setPositions(!positions)} className="rounded border border-line-strong px-3 py-2 text-[13px] font-semibold hover:bg-surface-2">
          {positions ? "查看决策" : "查看持仓"}
        </button>
        <button className="primary-action" aria-pressed={selected} disabled={!selected && full} onClick={onToggle}>
          <Icon name={selected ? "check" : "plus"} size={16} />
          {selected ? "已加入对比" : full ? "已选满 6 位" : "加入对比"}
        </button>
      </div>
    </div>
  );
}

export function Comparison({ agents, remove }: { agents: StrategyProfile[]; remove: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const ready = agents.length >= 2;
  const canBattle = agents.every(a => a.cfg);
  return (
    <section className="mt-3 border border-line bg-surface" aria-label="对比清单">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-[13px]">
        <h2 className="mr-2 font-bold">对比清单 <span className="num">{agents.length}/6</span></h2>
        {agents.map(a => (
          <button key={a.id} onClick={() => remove(a.id)} aria-label={`移除${a.name}`} className="inline-flex max-w-full items-center gap-1 rounded bg-surface-2 px-2 py-1 hover:bg-highlight">
            <span className="truncate">{a.name}</span><Icon name="cross" size={15} />
          </button>
        ))}
        {ready ? (
          <button className="primary-action ml-auto" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? "收起对比" : "查看对比"}
          </button>
        ) : (
          <span className="text-xs text-ink-3">{agents.length ? "再选 1 位即可对比" : "选择 2 至 6 位交易员，比较已有回测结果"}</span>
        )}
      </div>
      {expanded && ready && (
        <>
          <div className="overflow-x-auto border-t border-line">
            <table className="dtbl whitespace-nowrap">
              <thead><tr>{["交易员", "周期", "总收益", "最大回撤", "夏普", "风险分", "稳健度"].map((label, i) => (
                <th key={label} className={i ? "text-right" : ""}>{label}</th>
              ))}</tr></thead>
              <tbody>{agents.map(a => (
                <tr key={a.id} className="num text-right">
                  <td className="text-left font-sans font-semibold"><Link prefetch={false} href={`/agents/${a.id}`}>{a.name}</Link></td>
                  <td>{a.simDays ?? a.days} 日</td>
                  <td className={a.totalReturn >= 0 ? "up" : "down"}>{fmtPct(a.totalReturn)}</td>
                  <td>{fmtPct(a.maxDD)}</td><td>{a.sharpe.toFixed(2)}</td><td>{a.riskScore}</td><td>{a.robustness.stabilityScore}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-ink-2">
            {canBattle ? (
              <>
                <span>各策略沿用原回测周期。前往对决可统一行情和周期，开始对决时消耗 1 次额度。</span>
                <Link prefetch={false} className="font-bold hover:underline" href={`/battle?${agents.map(a => "pick=" + a.id).join("&")}`}>前往对决 →</Link>
              </>
            ) : "部分档案缺少策略配置，仅支持对比已有结果。"}
          </div>
        </>
      )}
    </section>
  );
}
