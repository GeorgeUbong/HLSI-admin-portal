"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Menu, Package, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { adminLogout } from "../_api/api.routes";
import logo from "../assets/logo3.jpeg";

const navigationItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Inventory", href: "/inventory", icon: Package },
];

function NavLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {navigationItems.map(({ label, href, icon: Icon }) => {
        const isActive =
          pathname === href ||
          (href === "/inventory" &&
            (pathname.startsWith("/inventory/") ||
              pathname.startsWith("/products")));

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarContent({
  pathname,
  adminEmail,
  onLogout,
  onNavigate,
}: {
  pathname: string;
  adminEmail: string;
  onLogout: () => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="px-5 py-6">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Image
            src={logo}
            alt="HLSI logo"
            width={40}
            height={40}
            className="size-10 rounded-xl object-contain"
          />
          <span className="text-base font-semibold tracking-tight">
            Inventory
          </span>
        </Link>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto px-3">
        <NavLinks pathname={pathname} onNavigate={onNavigate} />
      </div>

      {/* Footer */}
      <div className="border-t border-border px-5 py-5">
        <div className="mb-3 min-w-0 px-2">
          <p className="text-xs font-medium text-muted-foreground">
            Signed in as
          </p>
          <p
            title={adminEmail}
            className="mt-1 truncate text-sm font-medium text-foreground"
          >
            {adminEmail}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onLogout}
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive"
        >
          <LogOut aria-hidden="true" className="size-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}

const subscribeNoop = () => () => {};

function getAdminEmailSnapshot() {
  try {
    return window.localStorage.getItem("inventory_admin_email") ?? "Admin account";
  } catch {
    return "Admin account";
  }
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const adminEmail = useSyncExternalStore(
    subscribeNoop,
    getAdminEmailSnapshot,
    () => "Admin account",
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  /* Close drawer when the route changes */
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) setMobileOpen(false);
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pathname]);

  /* Trap focus & close on Escape */
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleLogout() {
    adminLogout();
    router.replace("/");
  }

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-white md:flex">
        <SidebarContent
          pathname={pathname}
          adminEmail={adminEmail}
          onLogout={handleLogout}
        />
      </aside>

      {/* ── Mobile top bar with hamburger ── */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b border-border bg-white px-4 md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          aria-controls="mobile-sidebar"
          onClick={() => setMobileOpen(true)}
          className="rounded-lg p-1.5 text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Menu className="size-5" />
        </button>

        <Link
          href="/dashboard"
          className="ml-3 flex items-center gap-2 text-foreground"
        >
          <Image
            src={logo}
            alt="HLSI logo"
            width={28}
            height={28}
            className="size-7 rounded-lg object-contain"
          />
          <span className="text-sm font-semibold tracking-tight">
            Inventory
          </span>
        </Link>
      </div>

      {/* ── Mobile drawer backdrop ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Mobile drawer panel ── */}
      <div
        id="mobile-sidebar"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-xl transition-transform duration-300 ease-in-out md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Close button */}
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <X className="size-5" />
        </button>

        <SidebarContent
          pathname={pathname}
          adminEmail={adminEmail}
          onLogout={handleLogout}
          onNavigate={() => setMobileOpen(false)}
        />
      </div>
    </>
  );
}
