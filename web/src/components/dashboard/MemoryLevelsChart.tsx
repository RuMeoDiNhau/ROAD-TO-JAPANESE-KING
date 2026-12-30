"use client";

import Link from "next/link";
import React from "react";
import { Clock } from "lucide-react";
import type { GoldenTimeSummary } from "@/core/srs-engine";
import type { MemoryLevel } from "@/core/types";

interface MemoryLevelsChartProps {
  distribution: Record<MemoryLevel, number>;
  goldenTime: GoldenTimeSummary;
}

const LEVEL_META: Array<{ level: MemoryLevel; label: string; hint: string }> = [
  { level: 1, label: "Cấp 1", hint: "Mới / Rất dễ quên" },
  { level: 2, label: "Cấp 2", hint: "Nhớ sơ (< 3 ngày)" },
  { level: 3, label: "Cấp 3", hint: "Nhớ khá (< 10 ngày)" },
  { level: 4, label: "Cấp 4", hint: "Nhớ vững (< 30 ngày)" },
  { level: 5, label: "Cấp 5", hint: "Thuộc sâu (≥ 30 ngày)" },
];

function formatNextDue(iso: string | null): string {
  if (!iso) return "Chưa có lịch kế tiếp";
  const diffMin = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (diffMin <= 0) return "Ngay bây giờ";
  if (diffMin < 60) return `Sau ${diffMin} phút`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `Sau ${diffH} giờ`;
  return `Sau ${Math.round(diffH / 24)} ngày`;
}

export function MemoryLevelsChart({
  distribution,
  goldenTime,
}: MemoryLevelsChartProps) {
  const total = Object.values(distribution).reduce((acc, n) => acc + n, 0);
  const maxVal = Math.max(1, ...Object.values(distribution));

  return (
    <div
      className="flex flex-col justify-between rounded-xl p-5"
      style={{
        backgroundColor: "var(--bg-card)",
        border: "1px solid var(--border-hairline)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-medium">5 cấp độ trí nhớ (FSRS)</h2>
          <p className="mt-0.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
            Nhấn vào từng cấp để ôn tập trung đúng nhóm từ
          </p>
        </div>
        <div
          className="font-mono-num inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px]"
          style={{
            backgroundColor: goldenTime.dueNow > 0 ? "var(--accent-soft)" : "var(--bg-raised)",
            color: goldenTime.dueNow > 0 ? "var(--accent)" : "var(--text-secondary)",
          }}
        >
          <Clock size={13} strokeWidth={1.5} />
          <span>
            {goldenTime.dueNow > 0
              ? `Thời điểm vàng: ${goldenTime.dueNow} thẻ ngay lúc này`
              : `Đợt vàng kế tiếp: ${formatNextDue(goldenTime.nextDueAt)}`}
          </span>
        </div>
      </div>

      {/* 5 Vertical Bars */}
      <div className="mt-6 grid grid-cols-5 gap-3">
        {LEVEL_META.map(({ level, label, hint }) => {
          const count = distribution[level];
          const heightPct = total === 0 ? 4 : Math.max(6, Math.round((count / maxVal) * 100));
          const isAccent = level === 1 && count > 0;
          return (
            <Link
              key={level}
              href={`/review?level=${level}`}
              title={`${label} — ${hint}: ${count} thẻ`}
              className="group flex flex-col items-center gap-2 rounded-lg p-2 transition-colors duration-150 hover:opacity-90"
              style={{ backgroundColor: "transparent" }}
            >
              <span
                className="font-mono-num text-[13px] font-medium"
                style={{ color: isAccent ? "var(--accent)" : "var(--text-primary)" }}
              >
                {count}
              </span>
              <div
                className="flex h-24 w-full items-end rounded-md p-1"
                style={{ backgroundColor: "var(--bg-raised)" }}
              >
                <div
                  className="w-full rounded-sm transition-all duration-200"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor:
                      count === 0
                        ? "var(--border-hairline)"
                        : level === 1
                        ? "var(--accent)"
                        : level === 5
                        ? "var(--positive)"
                        : "var(--text-secondary)",
                    opacity: count === 0 ? 0.5 : level === 1 || level === 5 ? 0.9 : 0.45 + level * 0.12,
                  }}
                />
              </div>
              <div className="text-center">
                <div className="text-[12px] font-medium" style={{ color: "var(--text-primary)" }}>
                  {label}
                </div>
                <div
                  className="hidden text-[11px] sm:block"
                  style={{ color: "var(--text-muted)" }}
                >
                  {hint.split(" ")[0]}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div
        className="font-mono-num mt-4 flex items-center justify-between border-t pt-3 text-[12px]"
        style={{
          borderColor: "var(--border-hairline)",
          color: "var(--text-muted)",
        }}
      >
        <span>Trong 1 giờ tới: {goldenTime.dueWithin1h} thẻ</span>
        <span>Hôm nay: {goldenTime.dueToday} thẻ</span>
      </div>
    </div>
  );
}
