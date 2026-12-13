#!/usr/bin/env bash
# 从各应用根目录打包，接收器使用各自的锁文件安装依赖。
set -euo pipefail
files=(.next package.json pnpm-lock.yaml next.config.ts)
case "$1" in
  arena) test -s .next/arena-backtest.cjs ;;
  data) ;;
  *) exit 2 ;;
esac
test -s .next/BUILD_ID
if [[ -d public ]]; then files+=(public); fi
tar -czf "$2" --exclude='node_modules' --exclude='.next/cache' --exclude='.env*' "${files[@]}"
gzip -t "$2"
