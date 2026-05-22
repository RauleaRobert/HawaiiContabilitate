"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  FileText,
  Receipt,
  BarChart3,
  Settings,
  TreePalm,
  TrendingUp,
  Camera,
  Scale,
  PiggyBank,
} from "lucide-react";
import { cn } from "@/lib/utils";

const mainNavItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Firme", icon: Building2 },
];

const clientNavItems = [
  { href: "/invoices", label: "Facturi", icon: FileText },
  { href: "/incomes", label: "Incasari", icon: TrendingUp },
  { href: "/expenses", label: "Cheltuieli", icon: Receipt },
  { href: "/documents", label: "Documente", icon: Camera },
  { href: "/reports/profit", label: "Profit", icon: PiggyBank },
  { href: "/reports", label: "Rapoarte TVA", icon: BarChart3 },
];

const infoNavItems = [
  { href: "/legal", label: "ANAF & Legislatie", icon: Scale },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-sidebar wood-texture">
      {/* Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4873f]">
          <TreePalm className="h-4 w-4 text-white" />
        </div>
        <div className="flex flex-col">
          <span className="font-[var(--font-heading)] text-sm font-semibold text-sidebar-foreground tracking-tight">
            Aloha Woodcraft
          </span>
          <span className="text-[10px] text-sidebar-foreground/60 tracking-widest uppercase">
            Sibiu • Contabilitate
          </span>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-sidebar-foreground/40">
          General
        </p>
        {mainNavItems.map((item) => {
          const isActive = item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[#d4873f] text-white shadow-md shadow-[#d4873f]/20"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        <div className="my-4 border-t border-sidebar-border/50" />

        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-sidebar-foreground/40">
          Contabilitate
        </p>
        {clientNavItems.map((item) => {
          // /reports/profit must take priority over /reports
          const isActive =
            item.href === "/reports"
              ? pathname === "/reports"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[#d4873f] text-white shadow-md shadow-[#d4873f]/20"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        <div className="my-4 border-t border-sidebar-border/50" />

        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-sidebar-foreground/40">
          Informatii
        </p>
        {infoNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[#d4873f] text-white shadow-md shadow-[#d4873f]/20"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer with decorative wave */}
      <div className="border-t border-sidebar-border/50 p-3">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
            pathname === "/settings"
              ? "bg-[#d4873f] text-white shadow-md shadow-[#d4873f]/20"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          )}
        >
          <Settings className="h-4 w-4" />
          Setari
        </Link>
      </div>

      {/* Decorative bottom accent */}
      <div className="h-1 bg-gradient-to-r from-[#d4873f] via-[#e07b5a] to-[#2d8b7a]" />
    </aside>
  );
}
