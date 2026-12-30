"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Compass } from "lucide-react";
import { EXERCISE_SECTIONS, LESSONS, MANIFEST } from "@/core/content";
import {
  computeLessonProgress,
  getNextBestAction,
} from "@/core/roadmap-engine";
import {
  calculateStreak,
  getGoldenTimeSummary,
  getMemoryDistribution,
} from "@/core/srs-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type {
  DailyActivityRecord,
  MistakeRecord,
  QuizAttemptRecord,
  SrsCardRecord,
} from "@/core/types";
import { ActivityHeatmap } from "@/components/dashboard/ActivityHeatmap";
import { MemoryLevelsChart } from "@/components/dashboard/MemoryLevelsChart";
import { useStudyPreferences } from "@/state/study-preferences";

export default function DashboardPage() {
  const prefs = useStudyPreferences();
  const [cards, setCards] = useState<SrsCardRecord[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [ghostCount, setGhostCount] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [activity, setActivity] = useState<DailyActivityRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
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
      repo.getMistakes(),
    ]).then(([allCards, dueCards, quizAttempts, daily, mistakeList]) => {
      if (!mounted) return;
      setCards(allCards);
      setDueCount(dueCards.length);
      setGhostCount(allCards.filter((c) => c.mistakeCount > 0).length);
      setAttempts(quizAttempts);
      setActivity(daily);
      setMistakes(mistakeList);
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const streak = calculateStreak(activity.map((a) => a.dateKey));
  const vocabActivated = cards.filter((c) => c.itemType === "vocab").length;
  const completedSections = new Set(attempts.map((a) => a.sectionId)).size;
  const memoryDistribution = getMemoryDistribution(cards);
  const goldenTime = getGoldenTimeSummary(cards);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayReviews = activity.find((a) => a.dateKey === todayKey)?.reviewsCount ?? 0;
  const dailyGoal = prefs.studyPlan.dailyReviewGoal;
  const dailyPct = Math.min(100, Math.round((todayReviews / Math.max(1, dailyGoal)) * 100));
  const lessonProgress = computeLessonProgress(
    LESSONS,
    EXERCISE_SECTIONS,
    cards,
    attempts,
    mistakes
  );
  const nextAction = getNextBestAction(
    prefs.studyPlan,
    dueCount,
    mistakes.length,
    lessonProgress
  );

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

      {/* Study Roadmap Daily Strip */}
      {loaded && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="flex min-w-[240px] flex-1 items-start gap-3">
            <Compass
              size={18}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0"
              style={{ color: "var(--accent)" }}
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                <span>{nextAction.title}</span>
                <span
                  className="font-mono-num rounded px-1.5 py-0.5 text-[11px]"
                  style={{
                    backgroundColor: "var(--bg-raised)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Hôm nay: {todayReviews}/{dailyGoal} lượt ({dailyPct}%)
                </span>
              </div>
              <p className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                {nextAction.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/roadmap"
              className="flex h-8 items-center rounded-lg px-3 text-[12px]"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              Chỉnh lộ trình
            </Link>
            <Link
              href={nextAction.href}
              className="flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[12px] font-medium"
              style={{
                backgroundColor: "var(--btn-primary-bg)",
                color: "var(--btn-primary-text)",
              }}
            >
              <span>{nextAction.ctaLabel}</span>
              <ArrowRight size={13} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      )}

      {/* Mistakes Queue Callout (only shown when unresolved mistakes exist) */}
      {loaded && mistakes.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-3.5"
          style={{
            backgroundColor: "var(--negative-soft)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex items-center gap-2.5 text-[14px]">
            <AlertCircle size={16} strokeWidth={1.5} style={{ color: "var(--negative)" }} />
            <span>
              Kho câu sai đang có{" "}
              <strong className="font-mono-num">{mistakes.length}</strong> câu cần ôn lại
            </span>
          </div>
          <Link
            href="/mistakes"
            className="flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <span>Xử lý ngay</span>
            <ArrowRight size={13} strokeWidth={1.5} />
          </Link>
        </div>
      )}

      {/* Asymmetric 2/3 Charts + 1/3 Lesson Progress List */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <MemoryLevelsChart
            distribution={memoryDistribution}
            goldenTime={goldenTime}
          />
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
