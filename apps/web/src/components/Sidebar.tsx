"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Briefcase,
  Clapperboard,
  Cpu,
  Film,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  Package,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const CORE_NAV: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Campaigns", href: "/campaigns", icon: Clapperboard },
];

const MODE_NAV: NavItem[] = [
  { label: "Growth Reels", href: "/growth-reels", icon: Sparkles },
  { label: "Brand Promotion", href: "/brand-promotion", icon: Megaphone },
  { label: "Product Library", href: "/products", icon: Package },
  { label: "Brand Assets", href: "/brand-assets", icon: ImageIcon },
];

const MODULE_NAV: NavItem[] = [
  { label: "AI Creative Engine", href: "/creative-engine", icon: Cpu, badge: "Phase 3" },
  { label: "Social Media", href: "/social-media", icon: Share2, badge: "Phase 5" },
  { label: "Business Suite", href: "/business", icon: Briefcase, badge: "Phase 6" },
];

const SYSTEM_NAV: NavItem[] = [
  { label: "Auth & Access", href: "/auth", icon: ShieldCheck },
  { label: "System Health", href: "/system-health", icon: Activity },
  { label: "Settings", href: "/settings", icon: Settings },
];

function NavSection({
  title,
  items,
  pathname,
  onNavigate,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div>
      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        {title}
      </p>
      <ul className="space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "border border-cinema-amber/30 bg-cinema-amber/10 text-cinema-gold"
                    : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-cinema-amber" : "text-zinc-500 group-hover:text-zinc-300"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="shrink-0 rounded-md border border-white/[0.08] bg-obsidian-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                    {item.badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  const content = (
    <div className="flex h-full flex-col border-r border-white/[0.08] bg-obsidian-900/95 backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-4">
        <Link href="/" onClick={onClose} className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cinema-amber/40 bg-gradient-to-br from-cinema-amber/25 to-cinema-amber/5 text-cinema-gold shadow-glow">
            <Film className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-white">
              Ad Studio AI
            </div>
            <div className="text-[11px] text-zinc-500">Production Console</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <NavSection title="Studio Core" items={CORE_NAV} pathname={pathname} onNavigate={onClose} />
        <NavSection title="Production Modes" items={MODE_NAV} pathname={pathname} onNavigate={onClose} />
        <NavSection title="Pipeline Modules" items={MODULE_NAV} pathname={pathname} onNavigate={onClose} />
        <NavSection title="System" items={SYSTEM_NAV} pathname={pathname} onNavigate={onClose} />
      </nav>

      <div className="border-t border-white/[0.08] p-4">
        <div className="rounded-xl border border-white/[0.08] bg-obsidian-850 p-3">
          <p className="text-[11px] font-semibold text-zinc-200">
            Strict Mode Separation
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
            Growth Reels and Brand Promotion are isolated at database level.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <aside className="relative z-10 h-full w-64 max-w-[85vw]">{content}</aside>
        </div>
      )}
    </>
  );
}
