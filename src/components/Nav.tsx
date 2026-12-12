"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@zmzai/theme/components/icon";
import { Logo } from "@zmzai/theme/brand";
import { AUTH_ORIGIN, loginUrl, type SessionUser } from "@/lib/auth";

const pages = [
  ["/arena", "竞技场"],
  ["/battle", "对决"],
  ["/backtest", "回测"],
  ["/signals", "信号"],
  ["/portfolio", "跟单"],
  ["/learn", "学堂"],
  ["/pricing", "Pro"],
  ["/me", "我的"],
];

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState(AUTH_ORIGIN + "/login");
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    setOpen(false);
    setLogin(loginUrl(pathname));
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    const outside = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // 登出：POST 到 SSO 中心销毁会话。跨域时即使 CORS 阻止读响应，Set-Cookie 清会话
  // 仍由浏览器自动生效，随后跳回 auth 登录页（带 next 回跳）。
  const doLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch(`${AUTH_ORIGIN}/api/logout`, { method: "POST", credentials: "include" });
    } catch {
      // 静默：请求已发出，会话已销毁
    }
    const next = encodeURIComponent(
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin + (pathname || "/")
        : "/",
    );
    window.location.href = `${AUTH_ORIGIN}/login?next=${next}`;
  };

  useEffect(() => {
    let alive = true;
    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => alive && setUser(d.user ?? null))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <header ref={header} className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="site-width flex h-15 items-center gap-3 lg:gap-8">
        <Link href="/" aria-label="Colophon 首页" className="flex items-center gap-2 text-[21px] font-extrabold tracking-tight">
          <span className="grid size-8 place-items-center rounded bg-lemon"><Logo size={23} alt="" /></span>
          Colophon
        </Link>
        <button
          ref={menuButton}
          className="order-last grid size-10 place-items-center lg:hidden"
          aria-label={open ? "关闭菜单" : "打开菜单"}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "cross" : "menu"} size={21} />
        </button>
        <nav
          id="site-nav"
          aria-label="主导航"
          className={`${open ? "grid" : "hidden"} absolute inset-x-0 top-full max-h-[75dvh] grid-cols-2 gap-1 overflow-y-auto border-y border-line bg-surface p-3 shadow-lg lg:static lg:flex lg:h-full lg:border-0 lg:p-0 lg:shadow-none`}
        >
          {pages.map(([href, label]) => {
            const active = pathname.startsWith(href) || (href === "/arena" && (pathname === "/" || pathname.startsWith("/agents/")));
            return (
              <Link
                key={href}
                prefetch={false}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-center border-b-[3px] px-3 pt-[3px] text-sm font-semibold transition-colors max-lg:h-11 ${active ? "border-lemon text-ink max-lg:bg-highlight" : "border-transparent text-ink-2 hover:bg-surface-2 hover:text-ink"}`}
              >
                {label}
              </Link>
            );
          })}
          {!user && <a href={login} className="py-3 text-center text-sm sm:hidden">登录</a>}
          {user && (
            <button onClick={doLogout} className="h-11 text-sm lg:hidden" disabled={loggingOut}>
              {loggingOut ? "登出中…" : "登出"}
            </button>
          )}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3 text-[13px]">
          {user ? (
            <div className="hidden items-center gap-2 lg:flex">
              <Link prefetch={false} href="/me" className="max-w-24 truncate">{user.name}</Link>
              <button onClick={doLogout} disabled={loggingOut} aria-label="登出"><Icon name="logout" size={17} /></button>
            </div>
          ) : (
            <a href={login} className="hidden py-2 font-semibold sm:block">登录</a>
          )}
          <Link href="/create" prefetch={false} className="primary-action shrink-0">
            <Icon name="plus" size={16} />创建交易员
          </Link>
        </div>
      </div>
    </header>
  );
}
