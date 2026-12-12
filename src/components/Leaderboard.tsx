"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Agent } from "@/data/agents";
import { loadUserAgents } from "@/lib/userAgentStorage";
import { useFollows, toggleFollow } from "@/lib/follows";
import { fmtPct } from "@/lib/format";
import { TermHint } from "@/components/TermHint";
import { Comparison, StrategyPreview, type StrategyProfile } from "./StrategyPreview";
import { OnboardingTour } from "./OnboardingTour";
import {
  ensureSeasonArchive,
  loadSeasonSnapshots,
  MEDAL_LABEL,
  medalCls,
  monthKey,
  seasonDaysLeft,
  seasonTitle,
  leagueCls,
  LEAGUE_LABEL,
  leagueOf,
  type SeasonSnapshots,
  type SeasonTopEntry,
} from "@/lib/season";

type SortKey = "totalReturn" | "maxDD" | "sharpe" | "riskScore";

export function Leaderboard({ profiles, lastTradeDate }: { profiles: StrategyProfile[]; lastTradeDate: string }) {
  const [filter, setFilter] = useState("全部");
  const [sortKey, setSortKey] = useState<SortKey>("sharpe");
  const [dir, setDir] = useState<-1 | 1>(-1);
  const [userAgents, setUserAgents] = useState<Agent[]>([]);
  const [seasonView, setSeasonView] = useState<string>("live"); // "live" 或历史赛季 key
  const [snaps, setSnaps] = useState<SeasonSnapshots | null>(null);

  useEffect(() => {
    const refresh = () => {
      const local = loadUserAgents();
      setUserAgents(local);
      // 跨月自动结算上月榜单（幂等），并读取历史徽章
      ensureSeasonArchive([...profiles, ...local]);
      setSnaps(loadSeasonSnapshots());
    };
    refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("zmzai:agents-synced", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("zmzai:agents-synced", refresh);
    };
  }, [profiles]);

  const all = useMemo(() => [...profiles, ...userAgents], [profiles, userAgents]);
  const list = useMemo(() => {
    const f = all.filter((a) => filter === "全部" || a.market === filter);
    return [...f].sort((a, b) => (a[sortKey] - b[sortKey]) * dir);
  }, [all, filter, sortKey, dir]);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [followOnly, setFollowOnly] = useState(false);
  const followed = useFollows();
  const preview = useRef<HTMLElement>(null);
  const markets = ["全部", ...new Set(all.map(a => a.market))];
  const visible = followOnly ? list.filter(a => followed.includes(a.id)) : list;
  const active = visible.find(a => a.id === selectedId) ?? visible[0];
  const compared = picked.flatMap(id => all.filter(a => a.id === id));
  const historyMonths = Object.keys(snaps?.months ?? {}).sort().reverse();
  const curMonth = snaps ? monthKey() : "";
  const viewingHistory = seasonView !== "live";
  const myBest = [...all].sort((a, b) => b.sharpe - a.sharpe).findIndex(a => a.creator === "我");

  function togglePick(id: number) {
    setPicked(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
  }

  function selectAgent(id: number) {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 899px)").matches) {
      preview.current?.scrollIntoView({ block: "start" });
      preview.current?.focus({ preventScroll: true });
    }
  }

  function sortColumn(key: SortKey, label: string, className = "") {
    const sorted = sortKey === key;
    return (
      <th className={`text-right ${className}`} aria-sort={sorted ? (dir === -1 ? "descending" : "ascending") : "none"}>
        <div className="flex items-center justify-end gap-1">
          <button
            className={sorted ? "font-bold text-ink" : "hover:text-ink"}
            onClick={() => {
              setSortKey(key);
              setDir(sorted && dir === -1 ? 1 : -1);
            }}
          >
            {label}{sorted && (dir === -1 ? " ↓" : " ↑")}
          </button>
          <span className="hidden sm:inline-flex"><TermHint termKey={key} /></span>
        </div>
      </th>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="section-title">策略榜单</h1>
        <span className="text-xs text-ink-3">A 股行情截至 <span className="num">{lastTradeDate}</span></span>
        <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-ink-2">
          {myBest >= 0 && <span>我的最佳夏普排名 #{myBest + 1}</span>}
          {historyMonths.length ? (
            <select aria-label="切换赛季" className="rounded border border-line bg-surface px-2 py-1.5" value={seasonView} onChange={e => setSeasonView(e.target.value)}>
              <option value="live">{seasonTitle(curMonth)} · 进行中</option>
              {historyMonths.map(m => <option key={m} value={m}>{seasonTitle(m)} · 已结算</option>)}
            </select>
          ) : <span>{curMonth ? `${seasonTitle(curMonth)} · 剩 ${seasonDaysLeft()} 天` : "本赛季"}</span>}
          <OnboardingTour />
        </div>
      </div>

      {viewingHistory ? (
        <section className="border border-line bg-surface">
          <HistoryTable entries={snaps?.months[seasonView] ?? []} />
        </section>
      ) : (
        <div className="grid items-start gap-3.5 min-[900px]:grid-cols-[minmax(0,1.65fr)_minmax(330px,1fr)]">
          <section id="ranking" className="min-w-0 scroll-mt-20 border border-line bg-surface">
            <div className="flex flex-wrap items-center gap-1 border-b border-line px-3 py-3 sm:px-4">
              <h2 className="mr-2 text-[15px] font-bold">交易员</h2>
              {markets.map(m => (
                <button
                  key={m} aria-pressed={filter === m} onClick={() => setFilter(m)}
                  className="rounded px-2.5 py-1.5 text-[13px] font-semibold text-ink-2 hover:bg-surface-2 aria-pressed:bg-accent aria-pressed:text-accent-ink"
                >
                  {m}
                </button>
              ))}
              <button onClick={() => setFollowOnly(!followOnly)} aria-pressed={followOnly}
                className="ml-auto rounded border border-line px-2 py-1.5 text-xs hover:border-line-strong aria-pressed:border-lemon aria-pressed:bg-highlight">
                {followOnly ? "★" : "☆"} 只看关注
              </button>
            </div>
            <table className="dtbl standings">
              <thead>
                <tr>
                  <th>排名 / 名称</th>
                  <th className="hidden text-right sm:table-cell">周期</th>
                  {sortColumn("totalReturn", "收益")}
                  {sortColumn("maxDD", "回撤")}
                  {sortColumn("sharpe", "夏普")}
                  {sortColumn("riskScore", "风险分", "hidden xl:table-cell")}
                  <th className="text-center"><span className="sr-only">关注</span></th>
                </tr>
              </thead>
              <tbody>
                {visible.map((a, i) => (
                  <tr key={a.id} data-selected={active?.id === a.id} className="relative">
                    <td>
                      <button
                        className="flex w-full min-w-0 items-center gap-2 text-left after:absolute after:inset-0"
                        onClick={() => selectAgent(a.id)} aria-pressed={active?.id === a.id} aria-label={`查看${a.name}`}
                      >
                        <span className="num w-5 shrink-0 text-[11px] text-ink-3">{String(i + 1).padStart(2, "0")}</span>
                        <span className="truncate font-semibold">{a.name}</span>
                        <span className="hidden shrink-0 text-[11px] text-ink-3 lg:inline">{a.creator === "我" ? "我的" : a.market}</span>
                      </button>
                    </td>
                    <td className="num hidden text-right text-xs text-ink-3 sm:table-cell">{a.simDays ?? a.days} 日</td>
                    <td className={`num text-right ${a.totalReturn >= 0 ? "up" : "down"}`}>{fmtPct(a.totalReturn)}</td>
                    <td className="num text-right down">{fmtPct(a.maxDD)}</td>
                    <td className="num text-right font-semibold">{a.sharpe.toFixed(2)}</td>
                    <td className="num hidden text-right xl:table-cell">{a.riskScore}</td>
                    <td className="text-center">
                      <button aria-pressed={followed.includes(a.id)} aria-label={`${followed.includes(a.id) ? "取消关注" : "关注"}${a.name}`}
                        className="relative z-1 size-8 text-lg text-ink-3 hover:text-ink aria-pressed:text-ink" onClick={() => toggleFollow(a.id)}>
                        {followed.includes(a.id) ? "★" : "☆"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!visible.length && (
              <div className="px-3 py-12 text-center text-sm text-ink-2">
                当前筛选条件下暂无交易员。
                <button className="font-semibold underline" onClick={() => { setFilter("全部"); setFollowOnly(false); }}>查看全部</button>
              </div>
            )}
            <div className="flex flex-wrap justify-between gap-2 border-t border-line px-4 py-3 text-xs text-ink-3">
              <span>{visible.length} 位交易员 · 按各自回测周期展示</span>
              <Link prefetch={false} href="/match" className="font-semibold text-ink hover:underline">匹配风险偏好 →</Link>
            </div>
          </section>
          {active && (
            <aside ref={preview} tabIndex={-1} aria-label="策略速览" className="min-w-0 scroll-mt-20 border border-line bg-surface focus:outline-none min-[900px]:sticky min-[900px]:top-20">
              <StrategyPreview
                agent={active}
                selected={picked.includes(active.id)}
                full={compared.length >= 6}
                onToggle={() => togglePick(active.id)}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs font-semibold lg:px-5">
                <a className="min-[900px]:hidden" href="#ranking">↑ 返回榜单</a>
                <Link prefetch={false} href={`/portfolio?follow=${active.id}&capital=10000`} className="hover:underline">
                  模拟跟投 1 万 → ¥{Math.round(10000 * (1 + active.totalReturn / 100)).toLocaleString("zh-CN")}
                </Link>
                <Link prefetch={false} href={`/agents/${active.id}`} className="hover:underline">完整档案 →</Link>
              </div>
            </aside>
          )}
        </div>
      )}

      <Comparison agents={compared} remove={togglePick} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3">
        <span>模拟撮合 · A 股采用前复权日线，美股和加密资产采用模拟行情。历史表现不代表未来收益。</span>
        <details>
          <summary>赛季规则</summary>
          <p className="mt-2 max-w-lg">每月 1 日按夏普排名结算，前 10 名进入甲级，第 11 至 20 名进入乙级，第 21 至 30 名进入丙级。跨赛季自动升降级，前三名获得永久徽章。</p>
        </details>
      </div>
    </>
  );
}

/** 历史赛季结算表（只读） */
function HistoryTable({ entries }: { entries: SeasonTopEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="py-10 text-center text-[13px] text-ink-3">
        该赛季暂无结算记录（榜单为空时不会归档）
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="dtbl min-w-[620px]">
        <thead>
          <tr>
            <th>#</th>
            <th>交易员 / 策略</th>
            <th>市场</th>
            <th>联赛</th>
            <th className="text-right">结算时总收益</th>
            <th className="text-right">结算时夏普</th>
            <th>赛季荣誉</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <td className={`num ${e.rank <= 3 ? "font-extrabold" : "text-ink-3"}`}>
                <span className={e.rank <= 3 ? medalCls(e.rank) + " rounded px-1.5 py-0.5 text-[11px]" : ""}>
                  #{e.rank}
                </span>
              </td>
              <td>
                <Link prefetch={false} href={`/agents/${e.id}`} className="group flex items-center gap-2.5">
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded bg-surface-2 text-[16px]">
                    {e.emoji}
                  </span>
                  <span className="truncate font-semibold group-hover:text-accent">{e.name}</span>
                </Link>
              </td>
              <td>
                <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-bold">{e.market}</span>
              </td>
              <td>
                <span className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${leagueCls(e.league ?? leagueOf(e.rank))}`}
                  >
                    {LEAGUE_LABEL[e.league ?? leagueOf(e.rank)]}
                  </span>
                  {e.promoted && (
                    <span
                      className="rounded bg-accent/12 px-1 py-px text-[10px] font-bold text-accent"
                      title="跨赛季晋级"
                    >
                      ↑ 晋级
                    </span>
                  )}
                  {e.relegated && (
                    <span
                      className="rounded bg-danger/12 px-1 py-px text-[10px] font-bold text-danger"
                      title="跨赛季降级"
                    >
                      ↓ 降级
                    </span>
                  )}
                </span>
              </td>
              <td className={`num text-right ${e.totalReturn >= 0 ? "up" : "down"}`}>{fmtPct(e.totalReturn)}</td>
              <td className="num text-right font-extrabold">{e.sharpe.toFixed(2)}</td>
              <td>
                {e.rank <= 3 ? (
                  <span className={`rounded px-1.5 py-0.5 text-[10.5px] font-bold ${medalCls(e.rank)}`}>
                    {MEDAL_LABEL[e.rank]}
                  </span>
                ) : (
                  <span className="text-[12px] text-ink-3">入围 TOP{e.rank}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
