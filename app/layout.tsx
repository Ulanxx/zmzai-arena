import type { Metadata, Viewport } from "next";

import "./globals.css";

// 中文主字体 MiSans 走 jsDelivr CDN @font-face（globals.css），不用 next/font 加载 CJK。
export const metadata: Metadata = {
  title: "Data · Ulanxx",
  description: "Ulanxx 的行情服务，提供 A 股与加密资产的日线和报价 API。",
};

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
