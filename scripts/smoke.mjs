// 验证独立发布包，不读取开发环境密钥，不调用真实行情或计费服务。
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const host = "127.0.0.1";
async function listen(server) {
  server.listen(0, host);
  await once(server, "listening");
  return server.address().port;
}

async function start(stops, root, app, env) {
  const cwd = join(root, app);
  const tar = join(root, app + ".tgz");
  const src = resolve("apps", app);
  mkdirSync(cwd);
  execFileSync("bash", ["../../scripts/pack.sh", app === "web" ? "arena" : "data", tar], { cwd: src });
  execFileSync("tar", ["xzf", tar], { cwd });
  symlinkSync(join(src, "node_modules"), join(cwd, "node_modules"), "dir");
  const probe = createServer();
  const port = await listen(probe);
  await new Promise((done) => probe.close(done));
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", host, "-p", String(port)], {
    cwd, stdio: "inherit",
    env: { PATH: process.env.PATH, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1", ...env },
  });
  stops.push(async () => {
    if (server.exitCode !== null || server.signalCode) return;
    const exit = once(server, "exit");
    server.kill();
    await exit;
  });
  const origin = "http://" + host + ":" + port;
  // 启动时可能要预热整套策略。探活连接单独关闭，不复用到业务请求。
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline && server.exitCode === null && !server.signalCode) {
    const res = await fetch(origin + "/api/health", { headers: { Connection: "close" }, signal: AbortSignal.timeout(30000) }).catch(() => null);
    if (res?.ok && (await res.json()).ok) return origin;
    await delay(150);
  }
  assert.fail(app + " 启动失败");
}

test("独立发布包：Arena 经鉴权调用 Data，执行实盘模式回测并透传行情异常", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "arena-smoke-"));
  const provider = createServer((req, res) => {
    assert.match(req.url, /^\/api\/v3\/klines\?symbol=BTCUSDT/);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(Array.from({ length: 30 }, (_, i) =>
      [Date.UTC(2025, 0, i + 1), 100 + i, 102 + i, 99 + i, 101 + i, 1000])));
  });
  const base = "http://" + host + ":" + await listen(provider);
  const key = randomUUID();
  // 子进程退出后再清理包和临时账本。
  const servers = [];
  t.after(async () => {
    for (const stop of servers.reverse()) await stop();
    provider.close();
    rmSync(root, { recursive: true, force: true });
  });
  const data = await start(servers, root, "data", {
    DATA_SERVICE_KEY_CURRENT: key, BINANCE_API_BASE: base, BINANCE_FALLBACK_BASES: base,
  });
  const web = await start(servers, root, "web", {
    DATA_ORIGIN: data, DATA_SERVICE_KEY: key, ARENA_DATA_DIR: join(root, "ledger"),
  });
  const bars = data + "/api/v1/bars/BTC?range=1m";
  assert.equal((await fetch(bars)).status, 401);
  assert.equal((await fetch(bars, { headers: { Authorization: "Bearer invalid" } })).status, 403);
  const cfg = { id: 1, style: "momentum", universe: ["BTC"], maxSingle: 0.08,
    minCash: 0.2, stopDD: 0.05, rebalance: 5, aggr: 28 };
  const backtest = (symbol) => fetch(web + "/api/backtest", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cfg, symbols: [symbol], dataSource: "real", simDays: 30, seed: 42 }),
  });
  const ok = await backtest("BTC");
  const result = await ok.json();
  assert.equal(ok.status, 200, JSON.stringify(result).slice(0, 260));
  assert.equal(result.dataSource, "real");
  assert.equal(result.engine, "local");
  assert.ok(result.result.nav.length > 0);
  assert.deepEqual(result.snapshot.symbols, ["BTC"]);
  assert.equal(result.snapshot.days, 30);
  const missing = await backtest("600519");
  assert.equal(missing.status, 503);
  assert.equal((await missing.json()).code, "UNAVAILABLE");
});
