"use client";

// 轻量页面打点：路由变化时 sendBeacon 一条 {path, ref} 到 /api/collect。
// beacon 不阻塞页面；不执行 JS 的爬虫天然不计入——度量的是真人访问。
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function PageAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    const payload = JSON.stringify({
      path: pathname,
      ref: document.referrer && !document.referrer.includes("arena.zmzai.cloud") ? document.referrer : "",
    });
    try {
      navigator.sendBeacon?.("/api/collect", new Blob([payload], { type: "application/json" }));
    } catch {
      // 打点失败静默
    }
  }, [pathname]);

  return null;
}
