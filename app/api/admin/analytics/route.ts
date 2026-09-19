import { NextRequest, NextResponse } from "next/server";
import { summarize } from "@/lib/analytics-store";
import { listAccounts } from "@/lib/billing-store";
import { isBillingAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

// 访问分析汇总（运营视角）：近 N 天 PV/UV、热门页面、站外来源 + 计费账户概览。
// 鉴权与 grant 同款：x-admin-secret 或 SSO admin 账号。
// curl -H "x-admin-secret: $BILLING_ADMIN_SECRET" https://arena.zmzai.cloud/api/admin/analytics?days=14
export async function GET(req: NextRequest) {
  if (!(await isBillingAdmin(req))) {
    return NextResponse.json({ code: "FORBIDDEN", error: "无权限" }, { status: 403 });
  }

  const raw = req.nextUrl.searchParams.get("days");
  let days = 30;
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n) && n >= 1 && n <= 365) days = n;
  }

  let summary;
  try {
    summary = summarize(days);
  } catch {
    return NextResponse.json({ code: "ANALYTICS_UNAVAILABLE", error: "分析数据不可用" }, { status: 503 });
  }

  // 计费账户概览（分发漏斗的「账号化」一层）
  let accounts: { total: number; pro: number; loggedIn: number; anonymous: number } | null = null;
  try {
    const all = listAccounts();
    accounts = {
      total: all.length,
      pro: all.filter((a) => a.account.plan === "pro").length,
      loggedIn: all.filter((a) => !a.key.startsWith("anon:")).length,
      anonymous: all.filter((a) => a.key.startsWith("anon:")).length,
    };
  } catch {
    accounts = null;
  }

  return NextResponse.json({ analytics: summary, accounts });
}
