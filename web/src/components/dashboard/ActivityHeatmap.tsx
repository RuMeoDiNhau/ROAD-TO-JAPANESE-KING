"use client";

import React from "react";
import type { DailyActivityRecord } from "@/core/types";

interface ActivityHeatmapProps {
  records: DailyActivityRecord[];
  days?: number;
}

export function ActivityHeatmap({ records, days = 91 }: ActivityHeatmapProps) {
  const byDate = new Map<string, number>();
  for (const r of records) {
    byDate.set(
      r.dateKey,
      (r.reviewsCount || 0) + (r.quizzesCount || 0) * 5 + (r.conjugationCount || 0)
    );
  }

  const today = new Date();
  const cells: Array<{ dateKey: string; count: number; level: number }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const count = byDate.get(key) ?? 0;
    let level = 0;
    if (count >= 40) level = 4;
    else if (count >= 20) level = 3;
    else if (count >= 8) level = 2;
    else if (count >= 1) level = 1;
    cells.push({ dateKey: key, count, level });
  }

  const totalActions = cells.reduce((acc, c) => acc + c.count, 0);
  const activeDays = cells.filter((c) => c.count > 0).length;

  const levelColor = (level: number) => {
    switch (level) {
      case 1:
        return "rgba(15, 118, 110, 0.24)";
      case 2:
        return "rgba(15, 118, 110, 0.48)";
      case 3:
        return "rgba(15, 118, 110, 0.74)";
      case 4:
        return "var(--accent)";
      default:
        return "var(--bg-raised)";
    }
  };

  // Arrange into 13 columns of 7 days (vertical week columns)
  const weeks: Array<typeof cells> = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <div
      className="flex flex-col justify-between rounded-xl p-6"
      style={{
        backgroundColor: "var(--bg-card)",
        border: "1px solid var(--border-hairline)",
        boxShadow: "var(--shadow-card)",
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-medium" style={{ color: "var(--text-primary)" }}>
            Nhịp học 90 ngày gần nhất
          </h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-muted)" }}>
            <span className="font-mono-num" style={{ color: "var(--text-primary)" }}>
              {activeDays}
            </span>{" "}
            ngày có hoạt động ·{" "}
            <span className="font-mono-num" style={{ color: "var(--text-primary)" }}>
              {totalActions}
            </span>{" "}
            lượt ôn & bài tập
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
          <span>Ít</span>
          {[0, 1, 2, 3, 4].map((lv) => (
            <span
              key={lv}
              className="inline-block h-3 w-3 rounded-[3px]"
              style={{ backgroundColor: levelColor(lv) }}
            />
          ))}
          <span>Nhiều</span>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1.5">
              {week.map((cell) => (
                <div
                  key={cell.dateKey}
                  title={`${cell.dateKey}: ${cell.count} lượt học`}
                  className="h-4 w-4 rounded-[3px] transition-opacity duration-150 hover:opacity-80"
                  style={{
                    backgroundColor: levelColor(cell.level),
                    border: "1px solid var(--border-hairline)",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div
        className="font-mono-num mt-4 flex items-center justify-between border-t pt-3 text-[12px]"
        style={{
          borderColor: "var(--border-hairline)",
          color: "var(--text-muted)",
        }}
      >
        <span>{cells[0]?.dateKey}</span>
        <span>Hôm nay ({cells[cells.length - 1]?.dateKey})</span>
      </div>
    </div>
  );
}
