# Arena 与 Data

[策略研究与回测](https://arena.zmzai.cloud) · [行情服务](https://data.zmzai.cloud) · [Data API v1](apps/data/docs/api.md)

Arena 提交回测时通过 HTTP 向 Data 请求日线，并按交易日冻结为本次运行的行情快照。服务间鉴权、数据源密钥和发布流程各自独立。已有客户端可继续使用原有域名、路径和服务密钥。

| 目录 | 职责 | 运行方式 |
| --- | --- | --- |
| [apps/web](apps/web/README.md) | Arena 站点、回测 API、任务和额度 | `pnpm dev:web`，端口 3000 |
| [apps/data](apps/data/README.md) | Data 行情 API、数据源适配、缓存与限频 | `pnpm dev:data`，端口 3004 |
| [packages/contracts](packages/contracts/market.ts) | 两端共用的日线与区间类型 | 编译时引用 |
| [packages/engine](packages/engine) | 策略、行情快照、撮合、风控和指标 | 供 Web 服务端、浏览器和沙箱入口编译使用 |

## 本地开发

使用 Node 22 和 pnpm 10.34.5。在仓库根目录运行 `pnpm bootstrap`，按两个应用的独立锁文件安装依赖。仅开发某个服务时可单独运行 `pnpm -C apps/web install --frozen-lockfile` 或 `pnpm -C apps/data install --frozen-lockfile`。

1. 初次配置时分别参考两个应用的 `.env.example`，在对应目录建立 `.env.local`。保留已有配置。
2. 本地联调使用一条新生成的随机密钥，分别赋给 Data 的 `DATA_SERVICE_KEY_CURRENT` 和 Web 的 `DATA_SERVICE_KEY`。Web 的 `DATA_ORIGIN` 默认指向 `http://127.0.0.1:3004`。上游凭据仅放在 Data 端。
3. 在两个终端启动 `pnpm dev:data` 和 `pnpm dev:web`。模拟回测无需 Data。Web 本地开发账本默认在 `apps/web/.data`，生产环境继续使用原 `ARENA_DATA_DIR`。

## 验证

| 根目录命令 | 检查内容 |
| --- | --- |
| `pnpm typecheck` | 两个应用和它们引用的共享源码 |
| `pnpm test` | Data 测试、独立沙箱脚本与本地引擎的输出一致性 |
| `pnpm build` | 两套生产构建，包含 Web 的 `.next/arena-backtest.cjs` |
| `pnpm smoke` | 构建后，从两个独立发布包启动服务，验证鉴权、实盘模式回测和上游错误传递。使用模拟上游及临时账本 |

## 发布与回退

- [Deploy Arena](.github/workflows/deploy.yml) 处理 Web 和引擎变更。周一至周五北京时间 17:10 额外刷新行情快照。刷新脚本只写 `packages/engine/data/`。
- [Deploy Data](.github/workflows/deploy-data.yml) 处理 Data 变更。共享契约、打包脚本、根工具配置或公共发布流程变更触发两端。两个入口均支持手动运行。
- 两个服务分别取回自己的生产配置，打包后根目录包含各自的 `.next`、启动配置和锁文件。部署接收器继续按 `arena` 和 `data` 分开安装和切换版本。默认使用仓库的 `HK_DEPLOY_KEY`，Data 可通过 `HK_DATA_DEPLOY_KEY` 单独配置。
- 回退时只切换受影响服务的上一份已验证产物，再检查对应的 `/api/health` 和行情请求。跨服务改动保持新旧版本可互通。合仓前最后版本为 Arena `fba17cd` 和 Data `c45f41e`，两条提交历史都保留在本仓库。
