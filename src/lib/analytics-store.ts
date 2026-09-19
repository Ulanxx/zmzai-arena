// 访问分析数据层：JSONL 追加写（单实例 pm2 部署，无并发写问题）。
// 数据目录与计费账本同源（ARENA_DATA_DIR），按月切文件 analytics-YYYYMM.jsonl，跨版本保留。
// 打点走客户端 sendBeacon → /api/collect：不执行 JS 的爬虫天然不计入，度量的是真人访问。
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface PageView {
  ts: string; // ISO
  path: string;
  ref: string; // document.referrer（站外来源，站内跳转为空）
  sid: string; // 匿名访客 id（cookie，30 天）
  ip: string;
  ua: string;
}

const PREFIX = "analytics-";

const GLOBAL = globalThis as typeof globalThis & { __arenaAnalyticsDir?: string };

function dataDir(): string {
  if (GLOBAL.__arenaAnalyticsDir) return GLOBAL.__arenaAnalyticsDir;
  const dir =
    process.env.ARENA_DATA_DIR?.trim() ||
    (process.env.NODE_ENV === "production"
      ? join(process.cwd(), "..", "arena-data")
      : join(process.cwd(), ".data"));
  mkdirSync(dir, { recursive: true });
  GLOBAL.__arenaAnalyticsDir = dir;
  return dir;
}

function fileFor(iso: string): string {
  return `${PREFIX}${iso.slice(0, 7)}.jsonl`;
}

export function recordView(v: PageView): void {
  appendFileSync(join(dataDir(), fileFor(v.ts)), JSON.stringify(v) + "\n", "utf8");
}

function readMonth(month: string): PageView[] {
  const p = join(dataDir(), `${PREFIX}${month}.jsonl`);
  if (!existsSync(p)) return [];
  const out: PageView[] = [];
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const s = line.trim();
    if (!s) continue;
    try {
      out.push(JSON.parse(s) as PageView);
    } catch {
      // 脏行跳过（半行写入等极端情况）
    }
  }
  return out;
}

function recentMonths(n: number): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = 0; i < n; i++) {
    out.push(d.toISOString().slice(0, 7));
    d.setUTCMonth(d.getUTCMonth() - 1);
  }
  return out;
}

export interface DailyStat {
  date: string; // YYYY-MM-DD（UTC）
  pv: number;
  uv: number;
}

export interface AnalyticsSummary {
  days: number;
  totalPv: number;
  totalUv: number;
  daily: DailyStat[]; // 近 N 天（含空天，升序）
  topPaths: { name: string; pv: number }[]; // TOP 15
  topRefs: { name: string; pv: number }[]; // 站外来源 TOP 10
  firstSeen: string | null; // 最早一条记录（数据目录里现存最早月份）
}

// 日界按东八区（用户全中文，UTC 切日在当地晚八点不符合直觉）
const TZ_OFFSET_MS = 8 * 3_600_000;
function dayKey(tsIso: string): string {
  return new Date(Date.parse(tsIso) + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

export function summarize(days: number): AnalyticsSummary {
  // 读足够覆盖窗口的月文件：days 天最多跨 days/31+2 个月
  const views: PageView[] = [];
  const months = recentMonths(Math.ceil(days / 28) + 1);
  for (const m of months) views.push(...readMonth(m));

  // 窗口 = 以今天（东八区）收尾的连续 days 天
  const nowCn = new Date(Date.now() + TZ_OFFSET_MS);
  const start = new Date(nowCn);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  const todayKey = nowCn.toISOString().slice(0, 10);
  const startKey = start.toISOString().slice(0, 10);
  const win = views.filter((v) => {
    const d = dayKey(v.ts);
    return d >= startKey && d <= todayKey;
  });

  const byDay = new Map<string, { pv: number; sids: Set<string> }>();
  for (const v of win) {
    const date = dayKey(v.ts);
    let d = byDay.get(date);
    if (!d) byDay.set(date, (d = { pv: 0, sids: new Set() }));
    d.pv += 1;
    d.sids.add(v.sid || v.ip);
  }
  const daily: DailyStat[] = [];
  const totalSids = new Set<string>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const stat = byDay.get(date);
    daily.push({ date, pv: stat?.pv ?? 0, uv: stat?.sids.size ?? 0 });
    stat?.sids.forEach((s) => totalSids.add(s));
  }

  const byPath = new Map<string, number>();
  const byRef = new Map<string, number>();
  for (const v of win) {
    byPath.set(v.path, (byPath.get(v.path) ?? 0) + 1);
    if (v.ref) byRef.set(v.ref, (byRef.get(v.ref) ?? 0) + 1);
  }
  const rank = (m: Map<string, number>, n: number) =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([name, pv]) => ({ name, pv }));

  // 数据目录里现存的最早月份（感知「从什么时候开始有数据」）
  let firstSeen: string | null = null;
  try {
    const files = readdirSync(dataDir()).filter((f) => f.startsWith(PREFIX)).sort();
    firstSeen = files[0]?.slice(PREFIX.length, PREFIX.length + 7) ?? null;
  } catch {
    firstSeen = null;
  }

  return {
    days,
    totalPv: daily.reduce((s, d) => s + d.pv, 0),
    totalUv: totalSids.size,
    daily,
    topPaths: rank(byPath, 15),
    topRefs: rank(byRef, 10),
    firstSeen,
  };
}
