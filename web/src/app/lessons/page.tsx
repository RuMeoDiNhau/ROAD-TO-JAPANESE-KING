"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { getExercisesByLesson, getKanjiByMinnaLesson, LESSONS } from "@/core/content";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type { SrsCardRecord } from "@/core/types";

export default function LessonsIndexPage() {
  const [cards, setCards] = useState<SrsCardRecord[]>([]);

  useEffect(() => {
    let mounted = true;
    getProgressRepository()
      .getAllCards()
      .then((all) => {
        if (mounted) setCards(all);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const srsByLesson = new Map<number, number>();
  for (const c of cards) {
    if (c.itemType === "vocab") {
      srsByLesson.set(c.lessonId, (srsByLesson.get(c.lessonId) ?? 0) + 1);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] leading-[1.15] font-normal">Danh sách bài học</h1>
        <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
          Minna no Nihongo Sơ cấp I · Chọn bài để đọc ngữ pháp, kích hoạt SRS từ vựng, tra Kanji và làm bài tập
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {LESSONS.map((lesson) => {
          const activeCount = srsByLesson.get(lesson.id) ?? 0;
          const pct =
            lesson.vocabCount > 0
              ? Math.round((activeCount / lesson.vocabCount) * 100)
              : 0;
          const kanjiCount = getKanjiByMinnaLesson(lesson.id).length;
          const exCount = getExercisesByLesson(lesson.id).reduce(
            (sum, s) => sum + s.questions.length,
            0
          );

          return (
            <Link
              key={lesson.id}
              href={`/lessons/${lesson.id}`}
              className="flex flex-col justify-between rounded-xl p-5 transition-colors duration-150"
              style={{
                backgroundColor: "var(--bg-card)",
                border: "1px solid var(--border-hairline)",
                boxShadow: "var(--shadow-card)",
              }}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono-num text-[12px]"
                    style={{ color: "var(--accent)" }}
                  >
                    Bài {lesson.id} · {lesson.titleJp}
                  </span>
                  <ArrowRight
                    size={15}
                    strokeWidth={1.5}
                    style={{ color: "var(--text-muted)" }}
                  />
                </div>
                <h2 className="mt-2 text-[17px] font-medium">{lesson.titleVi}</h2>
                <p
                  className="font-jp mt-1 text-[13px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {lesson.topic}
                </p>
              </div>

              <div className="mt-5 space-y-2">
                <div
                  className="font-mono-num flex items-center justify-between text-[12px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>
                    {lesson.vocabCount} từ · {kanjiCount} Kanji ·{" "}
                    {exCount > 0 ? `${exCount} câu bài tập` : "Lý thuyết & từ vựng"}
                  </span>
                  <span>
                    SRS {activeCount}/{lesson.vocabCount}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--bg-raised)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: "var(--accent)",
                    }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
