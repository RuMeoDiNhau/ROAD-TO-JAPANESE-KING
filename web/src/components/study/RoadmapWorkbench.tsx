"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Check, SlidersHorizontal } from "lucide-react";
import { EXERCISE_SECTIONS, LESSONS } from "@/core/content";
import {
  computeLessonProgress,
  computeRoadmapForecast,
  getNextBestAction,
  STUDY_PLAN_PRESETS,
} from "@/core/roadmap-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type {
  DailyActivityRecord,
  MistakeRecord,
  QuizAttemptRecord,
  SrsCardRecord,
} from "@/core/types";
import { useStudyPreferences } from "@/state/study-preferences";

export function RoadmapWorkbench() {
  const prefs = useStudyPreferences();
  const plan = prefs.studyPlan;

  const [cards, setCards] = useState<SrsCardRecord[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [todayActivity, setTodayActivity] = useState<DailyActivityRecord | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    const repo = getProgressRepository();
    const now = new Date();
    const todayKey = now.toISOString().slice(0, 10);
    Promise.all([
      repo.getAllCards(),
      repo.getDueCards(now),
      repo.getQuizAttempts(),
      repo.getMistakes(),
      repo.getDailyActivity(7),
    ]).then(([allCards, dueCards, quizAttempts, mistakeList, daily]) => {
      if (!mounted) return;
      setCards(allCards);
      setDueCount(dueCards.length);
      setAttempts(quizAttempts);
      setMistakes(mistakeList);
      setTodayActivity(daily.find((d) => d.dateKey === todayKey) ?? null);
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const progressList = computeLessonProgress(
    LESSONS,
    EXERCISE_SECTIONS,
    cards,
    attempts,
    mistakes
  );
  const forecast = computeRoadmapForecast(plan, progressList);
  const nextAction = getNextBestAction(plan, dueCount, mistakes.length, progressList);

  const todayReviews = todayActivity?.reviewsCount ?? 0;
  const dailyPct = Math.min(
    100,
    Math.round((todayReviews / Math.max(1, plan.dailyReviewGoal)) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Lộ trình học tập</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Chọn mức độ mặc định hoặc tự thiết lập nhịp học · Đồng bộ tự động sang phòng Chia thể và Luyện nhanh
          </p>
        </div>

        <Link
          href="/guide"
          className="flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium"
          style={{
            backgroundColor: "var(--bg-raised)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-strong)",
          }}
        >
          Xem hướng dẫn học
        </Link>
      </div>

      {/* Next Best Action + Daily Goal */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div
          className="flex flex-col justify-between gap-4 rounded-xl p-5 lg:col-span-2"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-strong)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div>
            <div className="text-[12px] font-medium" style={{ color: "var(--accent)" }}>
              Bước tiếp theo nên làm ngay lúc này
            </div>
            <h2 className="mt-1.5 text-[18px] font-medium">
              {loaded ? nextAction.title : "Đang tính bước ưu tiên..."}
            </h2>
            <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
              {nextAction.description}
            </p>
          </div>
          <div>
            <Link
              href={nextAction.href}
              className="inline-flex h-9 items-center gap-2 rounded-lg px-4 text-[13px] font-medium transition-opacity duration-150 hover:opacity-90"
              style={{
                backgroundColor: "var(--btn-primary-bg)",
                color: "var(--btn-primary-text)",
              }}
            >
              <span>{nextAction.ctaLabel}</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <div
          className="flex flex-col justify-between rounded-xl p-5"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div>
            <div className="text-[13px]" style={{ color: "var(--text-muted)" }}>
              Mục tiêu ôn SRS hôm nay
            </div>
            <div className="font-mono-num mt-2 flex items-baseline gap-1.5">
              <span className="text-[30px] leading-none font-medium">{todayReviews}</span>
              <span className="text-[14px]" style={{ color: "var(--text-muted)" }}>
                / {plan.dailyReviewGoal} lượt
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-1.5">
            <div
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: "var(--bg-raised)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${dailyPct}%`,
                  backgroundColor: dailyPct >= 100 ? "var(--positive)" : "var(--accent)",
                }}
              />
            </div>
            <div
              className="font-mono-num flex items-center justify-between text-[12px]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{dailyPct}% hoàn thành</span>
              <span>Đang ở Bài {plan.currentLessonId}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Preset Selector + Custom Settings */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div
          className="space-y-5 rounded-xl p-6 lg:col-span-2"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-medium">1. Chọn mức độ mặc định</h2>
            {plan.presetId === "custom" && (
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-medium"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                <SlidersHorizontal size={12} strokeWidth={1.5} />
                Đang dùng thiết lập tự chỉnh
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STUDY_PLAN_PRESETS.map((preset) => {
              const active = plan.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => prefs.applyStudyPreset(preset.id)}
                  className="flex cursor-pointer flex-col items-start rounded-xl p-4 text-left transition-colors duration-150"
                  style={{
                    backgroundColor: active ? "var(--bg-raised)" : "var(--bg-page)",
                    border: active
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-hairline)",
                  }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-[14px] font-medium">{preset.label}</span>
                    {active && <Check size={14} strokeWidth={2} style={{ color: "var(--accent)" }} />}
                  </div>
                  <p className="mt-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
                    {preset.subtitle}
                  </p>
                  <div
                    className="font-mono-num mt-3 space-y-0.5 text-[12px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <div>{preset.dailyReviewGoal} lượt SRS / ngày</div>
                    <div>{preset.dailyNewWordsGoal} từ mới / ngày</div>
                    <div>{preset.daysPerLesson} ngày / bài</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Custom Controls */}
          <div className="border-t pt-5" style={{ borderColor: "var(--border-hairline)" }}>
            <h3 className="text-[14px] font-medium">2. Tự thiết lập chi tiết theo ý thích</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Bài đang học hiện tại</span>
                <select
                  value={plan.currentLessonId}
                  onChange={(e) => {
                    const nextLesson = Number(e.target.value);
                    prefs.updateStudyPlan({
                      currentLessonId: nextLesson,
                      targetLessonId: Math.max(plan.targetLessonId, nextLesson),
                    });
                  }}
                  className="h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                >
                  {LESSONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      Bài {l.id}: {l.titleVi}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Mốc bài mục tiêu</span>
                <select
                  value={plan.targetLessonId}
                  onChange={(e) =>
                    prefs.updateStudyPlan({ targetLessonId: Number(e.target.value) })
                  }
                  className="h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                >
                  {LESSONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      Hoàn thành đến Bài {l.id}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Lượt ôn SRS / ngày</span>
                <input
                  type="number"
                  min={5}
                  max={300}
                  step={5}
                  value={plan.dailyReviewGoal}
                  onChange={(e) =>
                    prefs.updateStudyPlan({
                      dailyReviewGoal: Math.max(5, Math.min(300, Number(e.target.value) || 5)),
                    })
                  }
                  className="font-mono-num h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                />
              </label>

              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Từ mới nạp SRS / ngày</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={plan.dailyNewWordsGoal}
                  onChange={(e) =>
                    prefs.updateStudyPlan({
                      dailyNewWordsGoal: Math.max(1, Math.min(100, Number(e.target.value) || 1)),
                    })
                  }
                  className="font-mono-num h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                />
              </label>

              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Số ngày / bài học</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={plan.daysPerLesson}
                  onChange={(e) =>
                    prefs.updateStudyPlan({
                      daysPerLesson: Math.max(1, Math.min(30, Number(e.target.value) || 1)),
                    })
                  }
                  className="font-mono-num h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                />
              </label>

              <label className="space-y-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                <span>Ngày đích (tùy chọn)</span>
                <input
                  type="date"
                  value={plan.targetDateIso ?? ""}
                  onChange={(e) =>
                    prefs.updateStudyPlan({
                      targetDateIso: e.target.value ? e.target.value : null,
                    })
                  }
                  className="font-mono-num h-9 w-full rounded-lg px-2.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-page)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Forecast Panel */}
        <div
          className="flex flex-col justify-between space-y-4 rounded-xl p-6"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <div className="space-y-4">
            <h2 className="text-[16px] font-medium">Dự báo tiến độ</h2>
            <div className="space-y-3 text-[13px]">
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Bài chưa đạt 100%</span>
                <span className="font-mono-num font-medium">
                  {forecast.remainingLessons} bài (đến Bài {plan.targetLessonId})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Từ chưa nạp SRS</span>
                <span className="font-mono-num font-medium">
                  {forecast.remainingVocabToActivate} từ
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Thời gian dự kiến</span>
                <span className="font-mono-num font-medium" style={{ color: "var(--accent)" }}>
                  ~{forecast.estimatedDays} ngày
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Dự kiến hoàn thành</span>
                <span className="font-mono-num font-medium">
                  {forecast.estimatedFinishDateIso}
                </span>
              </div>
            </div>
          </div>

          {forecast.isBehindTargetDate && forecast.requiredDaysPerLesson !== null ? (
            <div
              className="rounded-lg p-3 text-[12px]"
              style={{
                backgroundColor: "rgba(217, 119, 6, 0.12)",
                color: "#b45309",
              }}
            >
              <div className="flex items-center gap-1.5 font-medium">
                <AlertTriangle size={14} strokeWidth={1.5} />
                <span>Nhịp hiện tại chậm hơn ngày đích</span>
              </div>
              <p className="mt-1">
                Để kịp ngày {plan.targetDateIso}, bạn cần giữ tối đa{" "}
                <strong className="font-mono-num">{forecast.requiredDaysPerLesson} ngày/bài</strong>{" "}
                hoặc nâng số từ mới mỗi ngày.
              </p>
            </div>
          ) : (
            <div
              className="rounded-lg p-3 text-[12px]"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-secondary)",
              }}
            >
              Phạm vi mặc định của phòng <strong>Chia thể</strong> và{" "}
              <strong>Luyện nhanh</strong> sẽ tự khóa trong khoảng{" "}
              <strong className="font-mono-num">Bài 1 → Bài {plan.currentLessonId}</strong>.
            </div>
          )}
        </div>
      </section>

      {/* Per-Lesson Automatic Progress Map */}
      <section
        className="overflow-x-auto rounded-xl"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid var(--border-hairline)" }}
        >
          <h2 className="text-[15px] font-medium">
            Bản đồ tiến độ từng bài (đo tự động từ IndexedDB)
          </h2>
          <span className="font-mono-num text-[12px]" style={{ color: "var(--text-muted)" }}>
            60% Từ vựng SRS + 40% Bài tập
          </span>
        </div>

        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr
              style={{
                backgroundColor: "var(--bg-raised)",
                borderBottom: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <th className="px-4 py-2.5 font-medium">Bài học</th>
              <th className="px-4 py-2.5 font-medium">Từ vựng SRS</th>
              <th className="px-4 py-2.5 font-medium">Bài tập</th>
              <th className="px-4 py-2.5 font-medium">Câu sai tồn</th>
              <th className="px-4 py-2.5 font-medium">Hoàn thành</th>
              <th className="px-4 py-2.5 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {progressList.map((row) => {
              const isCurrent = row.lessonId === plan.currentLessonId;
              return (
                <tr
                  key={row.lessonId}
                  style={{
                    borderBottom: "1px solid var(--border-hairline)",
                    backgroundColor: isCurrent ? "var(--bg-raised)" : "transparent",
                  }}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-medium">Bài {row.lessonId}</span>
                      <span style={{ color: "var(--text-secondary)" }}>{row.titleVi}</span>
                      {isCurrent && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                          }}
                        >
                          Đang học
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="font-mono-num px-4 py-3">
                    {row.vocabActive}/{row.vocabTotal}
                  </td>
                  <td className="font-mono-num px-4 py-3">
                    {row.sectionsTotal > 0 ? `${row.sectionsDone}/${row.sectionsTotal}` : "—"}
                  </td>
                  <td
                    className="font-mono-num px-4 py-3"
                    style={{
                      color: row.mistakesCount > 0 ? "var(--negative)" : "var(--text-muted)",
                    }}
                  >
                    {row.mistakesCount}
                  </td>
                  <td className="font-mono-num px-4 py-3 font-medium">
                    <span
                      style={{
                        color:
                          row.completionPct >= 100
                            ? "var(--positive)"
                            : row.completionPct > 0
                            ? "var(--accent)"
                            : "var(--text-muted)",
                      }}
                    >
                      {row.completionPct}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() =>
                            prefs.updateStudyPlan({ currentLessonId: row.lessonId })
                          }
                          className="h-7 cursor-pointer rounded-md px-2.5 text-[12px]"
                          style={{
                            backgroundColor: "var(--bg-page)",
                            color: "var(--text-secondary)",
                            border: "1px solid var(--border-hairline)",
                          }}
                        >
                          Đặt đang học
                        </button>
                      )}
                      <Link
                        href={`/lessons/${row.lessonId}`}
                        className="inline-flex h-7 items-center rounded-md px-2.5 text-[12px] font-medium"
                        style={{
                          backgroundColor: "var(--btn-primary-bg)",
                          color: "var(--btn-primary-text)",
                        }}
                      >
                        Mở bài
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
