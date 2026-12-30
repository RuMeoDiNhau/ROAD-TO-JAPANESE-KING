"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { LESSONS, MANIFEST } from "@/core/content";
import { calculateStreak } from "@/core/srs-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type { DailyActivityRecord, QuizAttemptRecord, SrsCardRecord } from "@/core/types";
import { ActivityHeatmap } from "@/components/dashboard/ActivityHeatmap";

export default function DashboardPage() {
  const [cards, setCards] = useState<SrsCardRecord[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [ghostCount, setGhostCount] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [activity, setActivity] = useState<DailyActivityRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    const repo = getProgressRepository();
    const now = new Date();
    Promise.all([
      repo.getAllCards(),
      repo.getDueCards(now),
      repo.getQuizAttempts(),
      repo.getDailyActivity(91),
    ]).then(([allCards, dueCards, quizAttempts, daily]) => {
      if (!mounted) return;
      setCards(allCards);
      setDueCount(dueCards.length);
      setGhostCount(allCards.filter((c) => c.mistakeCount > 0).length);
      setAttempts(quizAttempts);
      setActivity(daily);
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const streak = calculateStreak(activity.map((a) => a.dateKey));
  const vocabActivated = cards.filter((c) => c.itemType === "vocab").length;
  const completedSections = new Set(attempts.map((a) => a.sectionId)).size;

  const srsByLesson = new Map<number, number>();
  for (const c of cards) {
    if (c.itemType === "vocab") {
      srsByLesson.set(c.lessonId, (srsByLesson.get(c.lessonId) ?? 0) + 1);
    }
  }

  return (
    <div className="space-y-8">
      {/* Page Header — context title, no greeting headline */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Tổng quan học tập</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Minna no Nihongo Bài 1–{MANIFEST.lessonCount} · Dữ liệu đồng bộ từ Markdown trong repo
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/review"
            className="flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-medium transition-opacity duration-150 hover:opacity-90"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            <span>Vào ôn tập SRS</span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </Link>
          <Link
            href="/conjugation"
            className="flex h-9 items-center rounded-lg px-4 text-[13px] font-medium transition-colors duration-150"
            style={{
              backgroundColor: "var(--bg-raised)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            Luyện chia thể
          </Link>
        </div>
      </div>

      {/* 4 Compact Stat Cards — Pure numbers, tabular-nums, zero decorative icons */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="text-[13px]" style={{ color: "var(--text-muted)" }}>
            Thẻ đến hạn hôm nay
          </div>
          <div
            className="font-mono-num mt-2 text-[32px] leading-none font-medium"
            style={{ color: dueCount > 0 ? "var(--accent)" : "var(--text-primary)" }}
          >
            {loaded ? dueCount : "—"}
          </div>
          <div className="mt-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
            {ghostCount} thẻ từng đánh quên
          </div>
        </div>

        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="text-[13px]" style={{ color: "var(--text-muted)" }}>
            Chuỗi ngày học liên tiếp
          </div>
          <div className="font-mono-num mt-2 text-[32px] leading-none font-medium">
            {loaded ? `${streak} ngày` : "—"}
          </div>
          <div className="mt-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
            Tính theo lịch ôn và bài tập cục bộ
          </div>
        </div>

        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="text-[13px]" style={{ color: "var(--text-muted)" }}>
            Từ vựng đã đưa vào SRS
          </div>
          <div className="font-mono-num mt-2 text-[32px] leading-none font-medium">
            {loaded ? vocabActivated : "—"}
          </div>
          <div className="font-mono-num mt-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
            trên tổng {MANIFEST.vocabCount} từ (Bài 1–{MANIFEST.lessonCount})
          </div>
        </div>

        <div
          className="rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="text-[13px]" style={{ color: "var(--text-muted)" }}>
            Phần bài tập đã làm
          </div>
          <div className="font-mono-num mt-2 text-[32px] leading-none font-medium">
            {loaded ? completedSections : "—"}
          </div>
          <div className="font-mono-num mt-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
            trên {MANIFEST.exerciseSectionCount} phần ({MANIFEST.exerciseQuestionCount} câu)
          </div>
        </div>
      </section>

      {/* Asymmetric 2/3 Chart + 1/3 Lesson Progress List */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ActivityHeatmap records={activity} />
        </div>

        <div
          className="flex flex-col rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px] font-medium">Tiến độ từng bài</h2>
            <Link
              href="/lessons"
              className="text-[12px]"
              style={{ color: "var(--accent)" }}
            >
              Xem tất cả
            </Link>
          </div>

          <div className="mt-4 flex flex-col gap-1">
            {LESSONS.map((lesson) => {
              const activeInLesson = srsByLesson.get(lesson.id) ?? 0;
              const pct =
                lesson.vocabCount > 0
                  ? Math.round((activeInLesson / lesson.vocabCount) * 100)
                  : 0;
              return (
                <Link
                  key={lesson.id}
                  href={`/lessons/${lesson.id}`}
                  className="flex h-9 items-center justify-between gap-3 rounded-lg px-2.5 text-[13px] transition-colors duration-150 hover:opacity-85"
                  style={{ backgroundColor: "transparent" }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="font-mono-num w-11 shrink-0 text-[12px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Bài {lesson.id}
                    </span>
                    <span className="truncate" style={{ color: "var(--text-primary)" }}>
                      {lesson.titleVi}
                    </span>
                  </div>
                  <span
                    className="font-mono-num shrink-0 text-[12px]"
                    style={{ color: pct > 0 ? "var(--accent)" : "var(--text-muted)" }}
                  >
                    {pct}%
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
