"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as wanakana from "wanakana";
import { RotateCcw, Volume2 } from "lucide-react";
import { VOCAB_LIST } from "@/core/content";
import { speakJapanese } from "@/core/audio-tts";
import {
  buildConjugationDeck,
  getUnlockedRules,
  gradeConjugation,
  type ConjugationPrompt,
} from "@/core/conjugation-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import { Keycap } from "@/components/ui/Keycap";
import { useStudyPreferences } from "@/state/study-preferences";

export function ConjugationWorkbench() {
  const prefs = useStudyPreferences();
  const [minLesson, setMinLesson] = useState(4);
  const [maxLesson, setMaxLesson] = useState(() =>
    Math.max(4, prefs.studyPlan.currentLessonId)
  );
  const [deck, setDeck] = useState<ConjugationPrompt[]>(() =>
    buildConjugationDeck(VOCAB_LIST, 4, Math.max(4, prefs.studyPlan.currentLessonId), 15)
  );

  useEffect(() => {
    const syncedMax = Math.max(4, prefs.studyPlan.currentLessonId);
    setMaxLesson(syncedMax);
    setDeck(buildConjugationDeck(VOCAB_LIST, Math.min(minLesson, syncedMax), syncedMax, 15));
    setIndex(0);
    setAnswer("");
    setStatus("idle");
    setScore(0);
    setFinished(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.studyPlan.currentLessonId]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "wrong">("idle");
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const unlockedRules = useMemo(() => getUnlockedRules(maxLesson), [maxLesson]);
  const current = deck[index];

  function startNewDeck(newMin = minLesson, newMax = maxLesson) {
    const safeMin = Math.min(newMin, newMax);
    const nextDeck = buildConjugationDeck(VOCAB_LIST, safeMin, newMax, 15);
    setDeck(nextDeck);
    setIndex(0);
    setAnswer("");
    setStatus("idle");
    setScore(0);
    setFinished(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!current) return;

    if (status === "idle") {
      const ok = gradeConjugation(answer, current);
      setStatus(ok ? "correct" : "wrong");
      if (ok) setScore((s) => s + 1);
      return;
    }

    // Move to next prompt on second Enter
    if (index + 1 >= deck.length) {
      setFinished(true);
      await getProgressRepository().recordConjugationDrill(deck.length);
    } else {
      setIndex((i) => i + 1);
      setAnswer("");
      setStatus("idle");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Luyện chia thể khóa phạm vi</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Chỉ sinh câu hỏi từ động từ và tính từ trong khoảng bài bạn đã học
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span style={{ color: "var(--text-muted)" }}>Phạm vi:</span>
          <select
            value={minLesson}
            onChange={(e) => {
              const v = Number(e.target.value);
              setMinLesson(v);
              startNewDeck(v, Math.max(v, maxLesson));
            }}
            className="h-9 rounded-lg px-2.5"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {[4, 5, 6, 7, 8, 9, 10].map((l) => (
              <option key={l} value={l}>
                Từ Bài {l}
              </option>
            ))}
          </select>
          <select
            value={maxLesson}
            onChange={(e) => {
              const v = Number(e.target.value);
              setMaxLesson(v);
              startNewDeck(Math.min(minLesson, v), v);
            }}
            className="h-9 rounded-lg px-2.5"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {[4, 5, 6, 7, 8, 9, 10].map((l) => (
              <option key={l} value={l}>
                Đến Bài {l}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => startNewDeck()}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-medium"
            style={{
              backgroundColor: "var(--bg-raised)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <RotateCcw size={14} strokeWidth={1.5} />
            <span>Bộ mới</span>
          </button>
        </div>
      </div>

      {/* Unlocked rules list */}
      <div className="flex flex-wrap gap-1.5">
        {unlockedRules.map((r) => (
          <span
            key={r.id}
            className="rounded-md px-2.5 py-1 text-[12px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {r.labelVi}
          </span>
        ))}
      </div>

      {deck.length === 0 ? (
        <div
          className="rounded-2xl p-8 text-center text-[14px]"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          Không có động từ hoặc tính từ nào trong phạm vi đã chọn. Hãy mở rộng đến Bài 4–10.
        </div>
      ) : finished ? (
        <div
          className="mx-auto max-w-xl rounded-2xl p-8 text-center"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <div className="font-mono-num text-[32px] font-medium" style={{ color: "var(--accent)" }}>
            {score}/{deck.length}
          </div>
          <p className="mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Hoàn thành phiên luyện chia thể Bài {minLesson}–{maxLesson}
          </p>
          <button
            type="button"
            onClick={() => startNewDeck()}
            className="mt-6 h-10 cursor-pointer rounded-lg px-5 text-[14px] font-medium"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            Luyện thêm 15 câu mới
          </button>
        </div>
      ) : (
        <div
          className="mx-auto max-w-2xl rounded-2xl p-8"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div
            className="font-mono-num flex items-center justify-between text-[12px]"
            style={{ color: "var(--text-muted)" }}
          >
            <span>
              Câu {index + 1}/{deck.length} · Bài {current.vocab.lessonId}
            </span>
            <span>Đúng: {score}</span>
          </div>

          <div className="my-8 text-center">
            <div className="text-[13px] font-medium" style={{ color: "var(--accent)" }}>
              {current.rule.labelVi}
            </div>
            <div className="font-jp mt-3 flex items-center justify-center gap-3 text-[40px]">
              <span>{current.baseForm}</span>
              <button
                type="button"
                aria-label="Nghe từ gốc"
                onClick={() => speakJapanese(current.vocab.kana, prefs.ttsRate)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--text-secondary)",
                }}
              >
                <Volume2 size={15} strokeWidth={1.5} />
              </button>
            </div>
            {prefs.showMeaning && (
              <div className="mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                {current.vocab.meaning}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="mx-auto max-w-md space-y-3">
            <input
              type="text"
              autoFocus
              value={answer}
              onChange={(e) => {
                if (status !== "idle") return;
                setAnswer(wanakana.toKana(e.target.value, { IMEMode: true }));
              }}
              placeholder="Gõ dạng đã chia (Romaji tự đổi sang Kana)"
              className="font-jp h-12 w-full rounded-xl px-4 text-center text-[20px]"
              style={{
                backgroundColor: "var(--bg-page)",
                color: "var(--text-primary)",
                border:
                  status === "correct"
                    ? "1px solid var(--positive)"
                    : status === "wrong"
                    ? "1px solid var(--negative)"
                    : "1px solid var(--border-strong)",
              }}
            />

            {status !== "idle" && (
              <div
                className="rounded-xl p-4 text-[14px]"
                style={{
                  backgroundColor:
                    status === "correct"
                      ? "var(--positive-soft)"
                      : "var(--negative-soft)",
                }}
              >
                <div className="font-jp font-medium">
                  Đáp án chuẩn: {current.expectedAnswers[0]}
                </div>
                {current.trapNote && (
                  <div className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
                    {current.trapNote}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[14px] font-medium"
              style={{
                backgroundColor: "var(--btn-primary-bg)",
                color: "var(--btn-primary-text)",
              }}
            >
              <span>{status === "idle" ? "Kiểm tra" : "Câu tiếp theo"}</span>
              <Keycap>Enter</Keycap>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
