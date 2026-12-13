"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const ArenaStats = dynamic(() => import("../ArenaStats").then(m => m.ArenaStats));
const IndexTicker = dynamic(() => import("../IndexTicker").then(m => m.IndexTicker), {
  loading: () => <p role="status" className="mt-4 text-sm">正在加载大盘指数…</p>,
});
const StressTest = dynamic(() => import("../StressTest").then(m => m.StressTest), {
  loading: () => <p role="status" className="mt-4 text-sm">正在加载压力测试…</p>,
});

export function MarketPanels() {
  const [market, setMarket] = useState(false);
  const [stress, setStress] = useState(false);
  return (
    <>
      <details className="border border-line bg-surface px-4" onToggle={e => setMarket(e.currentTarget.open)}>
        <summary className="py-4 text-sm font-bold">竞技场概览与大盘指数</summary>
        {market && (
          <div className="border-t border-line pb-5">
            <ArenaStats />
            <IndexTicker />
          </div>
        )}
      </details>
      <details className="border border-line bg-surface px-4" onToggle={e => setStress(e.currentTarget.open)}>
        <summary className="py-4 text-sm font-bold">黑天鹅压力测试</summary>
        {stress && <div className="border-t border-line pb-5"><StressTest /></div>}
      </details>
    </>
  );
}
