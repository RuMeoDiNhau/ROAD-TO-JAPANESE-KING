"use client";

import Link from "next/link";
import React, { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type {
  ExerciseSection,
  KanjiItem,
  LessonItem,
  VocabItem,
} from "@/core/types";
import { MarkdownLessonView } from "@/components/study/MarkdownLessonView";
import { VocabTable } from "@/components/study/VocabTable";
import { KanjiGrid } from "@/components/study/KanjiGrid";
import { InteractiveQuizRunner } from "@/components/quiz/InteractiveQuizRunner";

interface LessonDetailClientProps {
  lesson: LessonItem;
  vocab: VocabItem[];
  kanji: KanjiItem[];
  exercises: ExerciseSection[];
  prevLessonId: number | null;
  nextLessonId: number | null;
}

type LessonTab = "grammar" | "vocab" | "kanji" | "exercises";

export function LessonDetailClient({
  lesson,
  vocab,
  kanji,
  exercises,
  prevLessonId,
  nextLessonId,
}: LessonDetailClientProps) {
  const [tab, setTab] = useState<LessonTab>("grammar");

  const totalQuestions = exercises.reduce((acc, s) => acc + s.questions.length, 0);

  const tabs: Array<{ id: LessonTab; label: string; count?: number }> = [
    { id: "grammar", label: "Lý thuyết ngữ pháp" },
    { id: "vocab", label: "Từ vựng", count: vocab.length },
    { id: "kanji", label: "Chữ Hán trong bài", count: kanji.length },
    { id: "exercises", label: "Bài tập tương tác", count: totalQuestions },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Lesson Navigation */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/lessons"
            className="inline-flex items-center gap-1.5 text-[13px]"
            style={{ color: "var(--text-muted)" }}
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            <span>Tất cả bài học</span>
          </Link>
          <h1 className="mt-2 text-[28px] leading-[1.15] font-normal">
            Bài {lesson.id}: {lesson.titleVi}
          </h1>
          <p className="font-jp mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            {lesson.titleJp} · {lesson.topic}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {prevLessonId !== null && (
            <Link
              href={`/lessons/${prevLessonId}`}
              className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px]"
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <ArrowLeft size={14} strokeWidth={1.5} />
              <span>Bài {prevLessonId}</span>
            </Link>
          )}
          {nextLessonId !== null && (
            <Link
              href={`/lessons/${nextLessonId}`}
              className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px]"
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <span>Bài {nextLessonId}</span>
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>
          )}
        </div>
      </div>

      {/* Tab Bar */}
      <div
        className="flex flex-wrap gap-1 border-b pb-3"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-[14px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: active ? "var(--bg-raised)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
                border: active
                  ? "1px solid var(--border-strong)"
                  : "1px solid transparent",
              }}
            >
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className="font-mono-num text-[12px]"
                  style={{ color: active ? "var(--accent)" : "var(--text-muted)" }}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "grammar" && (
        <div
          className="rounded-2xl p-6 lg:p-8"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <MarkdownLessonView markdown={lesson.grammarMarkdown} />
        </div>
      )}

      {tab === "vocab" && <VocabTable lessonId={lesson.id} items={vocab} />}

      {tab === "kanji" && <KanjiGrid items={kanji} showLessonFilter={false} />}

      {tab === "exercises" && (
        <InteractiveQuizRunner lessonId={lesson.id} sections={exercises} />
      )}
    </div>
  );
}
