"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  HelpCircle,
  Languages,
  LayoutGrid,
  Menu,
  Moon,
  Repeat,
  RotateCcw,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { useStudyPreferences } from "@/state/study-preferences";
import { MANIFEST } from "@/core/content";

const PRIMARY_NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutGrid },
  { href: "/roadmap", label: "Lộ trình", icon: Compass },
  { href: "/lessons", label: "Bài học", icon: BookOpen },
  { href: "/review", label: "Ôn tập SRS", icon: RotateCcw },
  { href: "/mistakes", label: "Kho câu sai", icon: AlertCircle },
  { href: "/kanji", label: "Chữ Hán", icon: Languages },
  { href: "/conjugation", label: "Chia thể", icon: Repeat },
  { href: "/practice", label: "Luyện nhanh", icon: Gamepad2 },
];

const SYSTEM_NAV = [
  { href: "/guide", label: "Hướng dẫn", icon: HelpCircle },
  { href: "/settings", label: "Sao lưu & Anki", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prefs = useStudyPreferences();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const renderNavLinks = () => (
    <>
      <div className="mt-6 mb-2 px-3 text-[12px] font-normal" style={{ color: "var(--text-muted)" }}>
        Học tập
      </div>
      <nav className="flex flex-col gap-0.5" aria-label="Điều hướng chính">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: active ? "var(--bg-raised)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                border: active ? "1px solid var(--border-hairline)" : "1px solid transparent",
              }}
            >
              <span className="flex w-4 shrink-0 items-center justify-center">
                <Icon
                  size={16}
                  strokeWidth={1.5}
                  style={{ color: active ? "var(--accent)" : "var(--text-muted)" }}
                />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 mb-2 px-3 text-[12px] font-normal" style={{ color: "var(--text-muted)" }}>
        Hệ thống
      </div>
      <nav className="flex flex-col gap-0.5" aria-label="Điều hướng hệ thống">
        {SYSTEM_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-[14px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: active ? "var(--bg-raised)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                border: active ? "1px solid var(--border-hairline)" : "1px solid transparent",
              }}
            >
              <span className="flex w-4 shrink-0 items-center justify-center">
                <Icon
                  size={16}
                  strokeWidth={1.5}
                  style={{ color: active ? "var(--accent)" : "var(--text-muted)" }}
                />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );

  return (
    <div className="flex min-h-screen w-full" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden w-[248px] shrink-0 flex-col justify-between p-4 lg:flex"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderRight: "1px solid var(--border-hairline)",
        }}
      >
        <div>
          <Link href="/" className="flex items-center gap-2.5 px-3 py-1.5">
            <span
              className="font-jp flex h-7 w-7 items-center justify-center rounded-md text-[14px] font-medium"
              style={{
                backgroundColor: "var(--btn-primary-bg)",
                color: "var(--btn-primary-text)",
              }}
            >
              日
            </span>
            <span className="text-[16px] font-medium tracking-tight" style={{ color: "var(--text-primary)" }}>
              Minna Master
            </span>
          </Link>
          {renderNavLinks()}
        </div>

        <div
          className="rounded-lg p-3 text-[12px]"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          <div className="font-medium" style={{ color: "var(--text-secondary)" }}>
            Kho học liệu cục bộ
          </div>
          <div className="font-mono-num mt-1 flex items-center justify-between">
            <span>Bài 1–{MANIFEST.lessonCount}</span>
            <span>{MANIFEST.vocabCount} từ · {MANIFEST.kanjiCount} Hán</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative z-10 flex w-[260px] flex-col p-4"
            style={{ backgroundColor: "var(--bg-sidebar)" }}
          >
            <div className="flex items-center justify-between px-2">
              <span className="text-[16px] font-medium">Minna Master</span>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                style={{ color: "var(--text-secondary)" }}
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            {renderNavLinks()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Control Bar */}
        <header
          className="sticky top-0 z-20 flex h-14 items-center justify-between px-6"
          style={{
            backgroundColor: "var(--bg-page)",
            borderBottom: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setMobileOpen(true)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg lg:hidden"
              style={{
                border: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <Menu size={16} strokeWidth={1.5} />
            </button>
            <span className="text-[13px]" style={{ color: "var(--text-muted)" }}>
              Minna no Nihongo N5 · Cá nhân
            </span>
          </div>

          {/* Global Study Toggles */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prefs.toggleKanji}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors duration-150"
              style={{
                backgroundColor: prefs.showKanji ? "var(--bg-raised)" : "transparent",
                color: prefs.showKanji ? "var(--text-primary)" : "var(--text-muted)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {prefs.showKanji ? <Eye size={14} strokeWidth={1.5} /> : <EyeOff size={14} strokeWidth={1.5} />}
              <span>Kanji</span>
            </button>

            <button
              type="button"
              onClick={prefs.toggleMeaning}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] transition-colors duration-150"
              style={{
                backgroundColor: prefs.showMeaning ? "var(--bg-raised)" : "transparent",
                color: prefs.showMeaning ? "var(--text-primary)" : "var(--text-muted)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {prefs.showMeaning ? <Eye size={14} strokeWidth={1.5} /> : <EyeOff size={14} strokeWidth={1.5} />}
              <span>Nghĩa</span>
            </button>

            <button
              type="button"
              onClick={prefs.toggleTheme}
              aria-label="Đổi giao diện sáng tối"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150"
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              {prefs.theme === "light" ? (
                <Moon size={15} strokeWidth={1.5} />
              ) : (
                <Sun size={15} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
