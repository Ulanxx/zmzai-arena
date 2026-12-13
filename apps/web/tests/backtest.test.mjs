import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { buildSync } from "esbuild";

test("沙箱单文件在没有仓库源码的目录中运行，与本地引擎结果一致", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "arena-engine-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  buildSync({
    entryPoints: ["../../packages/engine/backtest-assemble.ts", "../../packages/engine/strategies.ts"],
    bundle: true, platform: "node", format: "cjs", outdir: cwd,
  });
  const require = createRequire(import.meta.url);
  const { STRATEGIES } = require(join(cwd, "strategies.js"));
  const { assembleBacktestResult } = require(join(cwd, "backtest-assemble.js"));
  const input = { cfg: STRATEGIES[0], simDays: 90, seed: 42, tier: "Backtest" };
  writeFileSync(join(cwd, "config.json"), JSON.stringify(input));
  execFileSync(process.execPath, [join(process.cwd(), ".next/arena-backtest.cjs")], { cwd });
  const sandbox = JSON.parse(readFileSync(join(cwd, "result.json"), "utf8"));
  const expected = { ...assembleBacktestResult(input), engine: "sandbox" };
  assert.deepEqual(sandbox, JSON.parse(JSON.stringify(expected)));
  assert.ok(sandbox.nav.length > 0);
});
