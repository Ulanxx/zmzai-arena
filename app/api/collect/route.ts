import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { recordView } from "@/lib/analytics-store";

export const dynamic = "force-dynamic";

const SID_COOKIE = "arena_sid";
const SID_MAX_AGE = 60 * 60 * 24 * 30; // 30 天

// 页面访问打点（客户端 sendBeacon）。只收 path/ref 两个字段，身份用匿名 sid cookie，
// 不与登录账号关联；UA/IP 仅作汇总去重与排查，接口不对外返回明细。
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const o = body as Record<string, unknown>;
  const path = typeof o.path === "string" ? o.path.slice(0, 200) : null;
  if (!path || !path.startsWith("/")) return new NextResponse(null, { status: 204 });

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64);
  let sid = req.cookies.get(SID_COOKIE)?.value ?? "";
  let fresh = false;
  if (!sid) {
    sid = randomUUID();
    fresh = true;
  }

  try {
    recordView({
      ts: new Date().toISOString(),
      path,
      ref: typeof o.ref === "string" ? o.ref.slice(0, 300) : "",
      sid,
      ip,
      ua: (req.headers.get("user-agent") ?? "").slice(0, 300),
    });
  } catch {
    // 磁盘异常不影响页面本身，打点尽力而为
  }

  const res = new NextResponse(null, { status: 204 });
  if (fresh) {
    res.cookies.set(SID_COOKIE, sid, {
      maxAge: SID_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
  }
  return res;
}
