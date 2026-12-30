"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as wanakana from "wanakana";
import { RotateCcw, Volume2 } from "lucide-react";
import {
  getKanjiById,
  getVocabById,
  LESSONS,
  VOCAB_LIST,
} from "@/core/content";
import { speakJapanese } from "@/core/audio-tts";
import { gradeVocabTyping } from "@/core/quiz-grader";
import {
  previewIntervals,
  scheduleNextReview,
} from "@/core/srs-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type { ReviewRating, SrsCardRecord } from "@/core/types";
import { Keycap } from "@/components/ui/Keycap";
import { useStudyPreferences } from "@/state/study-preferences";

type SessionMode = "flashcard" | "typing";
type TrackMode = "srs" | "practice";

export function ReviewWorkbench() {
  const prefs = useStudyPreferences();
  const [queue, setQueue] = useState<SrsCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<SessionMode>("flashcard");
  const [trackMode, setTrackMode] = useState<TrackMode>("srs");
  const [lessonFilter, setLessonFilter] = useState<number | "all">("all");
  const [flipped, setFlipped] = useState(false);
  const [typingInput, setTypingInput] = useState("");
  const [typingResult, setTypingResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [completedCount, setCompletedCount] = useState(0);
  const [ghostCount, setGhostCount] = useState(0);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const repo = getProgressRepository();
    const lessonId = lessonFilter === "all" ? undefined : lessonFilter;
    const due = await repo.getDueCards(new Date(), lessonId);
    setQueue(due);
    setFlipped(false);
    setTypingInput("");
    setTypingResult("idle");
    setLoading(false);
  }, [lessonFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const currentCard = queue[0];
  const vocabItem = currentCard?.itemType === "vocab" ? getVocabById(currentCard.cardId) : undefined;
  const kanjiItem = currentCard?.itemType === "kanji" ? getKanjiById(currentCard.cardId) : undefined;

  const intervals = currentCard ? previewIntervals(currentCard, new Date()) : null;

  const handleGrade = useCallback(
    async (rating: ReviewRating) => {
      if (!currentCard) return;
      const now = new Date();
      const repo = getProgressRepository();

      if (trackMode === "srs") {
        const updated = scheduleNextReview(currentCard, rating, now);
        await repo.saveReview(updated, {
          cardId: currentCard.cardId,
          rating,
          mode,
          isCorrect: rating >= 3,
          reviewedAt: now.toISOString(),
        });

        setQueue((prev) => {
          const rest = prev.slice(1);
          // Ghost Review: cards marked Again return to the end of the current session
          if (rating === 1) {
            setGhostCount((g) => g + 1);
            return [...rest, updated];
          }
          return rest;
        });
      } else {
        await repo.recordPracticeReview({
          cardId: currentCard.cardId,
          rating,
          mode: "practice",
          isCorrect: rating >= 3,
          reviewedAt: now.toISOString(),
        });
        setQueue((prev) => prev.slice(1));
      }

      setCompletedCount((c) => c + 1);
      setFlipped(false);
      setTypingInput("");
      setTypingResult("idle");
    },
    [currentCard, mode, trackMode]
  );

  const handleSpeakCurrent = useCallback(() => {
    if (vocabItem) speakJapanese(vocabItem.kana, prefs.ttsRate);
    else if (kanjiItem) speakJapanese(kanjiItem.kunyomi !== "—" ? kanjiItem.kunyomi : kanjiItem.onyomi, prefs.ttsRate);
  }, [vocabItem, kanjiItem, prefs.ttsRate]);

  // Keyboard-first workflow: Space flip, 1-4 grade, R speak
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!currentCard) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space" && mode === "flashcard") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleSpeakCurrent();
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        handleGrade(Number(e.key) as ReviewRating);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentCard, flipped, mode, handleGrade, handleSpeakCurrent]);

  function handleTypingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentCard) return;
    let isCorrect = false;
    if (vocabItem) {
      isCorrect = gradeVocabTyping(typingInput, vocabItem.kana, vocabItem.kanji);
    } else if (kanjiItem) {
      isCorrect =
        typingInput.trim() === kanjiItem.character ||
        kanjiItem.hanViet.toLowerCase() === typingInput.trim().toLowerCase();
    }
    setTypingResult(isCorrect ? "correct" : "wrong");
    setFlipped(true);
  }

  async function quickActivateLesson(lessonId: number) {
    const items = VOCAB_LIST.filter((v) => v.lessonId === lessonId).map((v) => ({
      cardId: v.id,
      itemType: "vocab" as const,
      lessonId: v.lessonId,
    }));
    await getProgressRepository().activateCards(items);
    await loadQueue();
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Ôn tập SRS</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Lịch ôn FSRS kết hợp hàng đợi ôn lại thẻ quên ngay trong phiên
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={lessonFilter}
            onChange={(e) =>
              setLessonFilter(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="h-9 rounded-lg px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <option value="all">Tất cả bài đến hạn</option>
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Bài {l.id}
              </option>
            ))}
          </select>

          <div
            className="flex rounded-lg p-0.5"
            style={{
              backgroundColor: "var(--bg-raised)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {(["flashcard", "typing"] as SessionMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setFlipped(false);
                  setTypingResult("idle");
                }}
                className="h-8 cursor-pointer rounded-md px-3 text-[13px] transition-colors duration-150"
                style={{
                  backgroundColor: mode === m ? "var(--bg-card)" : "transparent",
                  color: mode === m ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                {m === "flashcard" ? "Flashcard" : "Gõ chữ"}
              </button>
            ))}
          </div>

          <div
            className="flex rounded-lg p-0.5"
            style={{
              backgroundColor: "var(--bg-raised)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {(["srs", "practice"] as TrackMode[]).map((tm) => (
              <button
                key={tm}
                type="button"
                onClick={() => setTrackMode(tm)}
                className="h-8 cursor-pointer rounded-md px-3 text-[13px] transition-colors duration-150"
                style={{
                  backgroundColor: trackMode === tm ? "var(--bg-card)" : "transparent",
                  color: trackMode === tm ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                {tm === "srs" ? "Tính lịch SRS" : "Luyện tự do"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Session Meta Strip */}
      <div
        className="font-mono-num flex flex-wrap items-center justify-between gap-2 rounded-xl px-5 py-3 text-[13px]"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
          color: "var(--text-secondary)",
        }}
      >
        <div className="flex items-center gap-6">
          <span>
            Còn lại: <strong style={{ color: "var(--text-primary)" }}>{queue.length}</strong>
          </span>
          <span>
            Đã ôn phiên này: <strong style={{ color: "var(--text-primary)" }}>{completedCount}</strong>
          </span>
          <span>
            Ôn lại thẻ quên: <strong style={{ color: "var(--accent)" }}>{ghostCount}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[12px]" style={{ color: "var(--text-muted)" }}>
          <span className="inline-flex items-center gap-1">
            <Keycap>Space</Keycap> Lật
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>1</Keycap>–<Keycap>4</Keycap> Chấm
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>R</Keycap> Nghe
          </span>
        </div>
      </div>

      {/* Main Study Stage (Moment #2 from Unslop Direction) */}
      {loading ? (
        <div
          className="flex h-80 items-center justify-center rounded-2xl text-[14px]"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          Đang tải hàng đợi SRS
        </div>
      ) : !currentCard || (!vocabItem && !kanjiItem) ? (
        <div
          className="rounded-2xl p-10 text-center"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <div className="text-[18px] font-medium">Không còn thẻ đến hạn</div>
          <p className="mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Bạn đã hoàn thành toàn bộ lịch ôn hiện tại hoặc chưa kích hoạt từ vựng bài học nào vào SRS.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {[1, 5, 8, 9, 10].map((lid) => (
              <button
                key={lid}
                type="button"
                onClick={() => quickActivateLesson(lid)}
                className="h-9 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium transition-colors duration-150"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-strong)",
                }}
              >
                Kích hoạt từ Bài {lid}
              </button>
            ))}
          </div>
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
          {/* Card Header */}
          <div className="flex items-center justify-between text-[12px]" style={{ color: "var(--text-muted)" }}>
            <span className="font-mono-num">
              {currentCard.itemType === "vocab" ? "Từ vựng" : "Chữ Hán"} · Bài {currentCard.lessonId} · {currentCard.state}
              {currentCard.mistakeCount > 0 ? ` · Sai ${currentCard.mistakeCount}` : ""}
            </span>
            <button
              type="button"
              onClick={handleSpeakCurrent}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-secondary)",
              }}
            >
              <Volume2 size={14} strokeWidth={1.5} />
              <span>Nghe</span>
              <Keycap>R</Keycap>
            </button>
          </div>

          {/* Prompt Surface */}
          <div className="my-10 text-center">
            {mode === "flashcard" ? (
              <>
                <div className="font-jp text-[44px] leading-tight font-normal">
                  {vocabItem
                    ? (prefs.showKanji && vocabItem.kanji) || vocabItem.kana
                    : kanjiItem?.character}
                </div>
                {flipped && (
                  <div
                    className="mt-6 border-t pt-6"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    {vocabItem ? (
                      <>
                        <div className="font-jp text-[24px]" style={{ color: "var(--accent)" }}>
                          {vocabItem.kana}
                        </div>
                        {vocabItem.kanji && (
                          <div className="font-jp mt-1 text-[15px]" style={{ color: "var(--text-muted)" }}>
                            Kanji: {vocabItem.kanji}
                          </div>
                        )}
                        <div className="mt-3 text-[18px] font-medium">
                          {vocabItem.meaning}
                        </div>
                      </>
                    ) : (
                      kanjiItem && (
                        <>
                          <div className="text-[22px] font-medium" style={{ color: "var(--accent)" }}>
                            {kanjiItem.hanViet} · {kanjiItem.meaning}
                          </div>
                          <div className="font-jp mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                            On: {kanjiItem.onyomi} · Kun: {kanjiItem.kunyomi}
                          </div>
                          <div className="font-jp mt-3 text-[13px]" style={{ color: "var(--text-muted)" }}>
                            {kanjiItem.examples.slice(0, 2).join(" / ")}
                          </div>
                        </>
                      )
                    )}
                  </div>
                )}
              </>
            ) : (
              /* Typing mode: show Vietnamese meaning -> type Romaji/Kana */
              <div className="space-y-5">
                <div className="text-[24px] font-medium">
                  {vocabItem ? vocabItem.meaning : `${kanjiItem?.hanViet} (${kanjiItem?.meaning})`}
                </div>
                <form onSubmit={handleTypingSubmit} className="mx-auto max-w-md space-y-3">
                  <input
                    type="text"
                    autoFocus
                    disabled={flipped}
                    value={typingInput}
                    onChange={(e) =>
                      setTypingInput(wanakana.toKana(e.target.value, { IMEMode: true }))
                    }
                    placeholder="Gõ Romaji (ví dụ: tabemasu → たべます)"
                    className="font-jp h-12 w-full rounded-xl px-4 text-center text-[20px]"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      color: "var(--text-primary)",
                      border:
                        typingResult === "correct"
                          ? "1px solid var(--positive)"
                          : typingResult === "wrong"
                          ? "1px solid var(--negative)"
                          : "1px solid var(--border-strong)",
                    }}
                  />
                  {!flipped && (
                    <button
                      type="submit"
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg text-[14px] font-medium"
                      style={{
                        backgroundColor: "var(--btn-primary-bg)",
                        color: "var(--btn-primary-text)",
                      }}
                    >
                      <span>Kiểm tra</span>
                      <Keycap>Enter</Keycap>
                    </button>
                  )}
                </form>

                {flipped && (
                  <div
                    className="mx-auto max-w-md rounded-xl p-4 text-[15px]"
                    style={{
                      backgroundColor:
                        typingResult === "correct"
                          ? "var(--positive-soft)"
                          : "var(--negative-soft)",
                    }}
                  >
                    <div className="font-jp text-[20px] font-medium">
                      {vocabItem
                        ? `${vocabItem.kana}${vocabItem.kanji ? ` (${vocabItem.kanji})` : ""}`
                        : kanjiItem?.character}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Footer */}
          {!flipped ? (
            mode === "flashcard" && (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[14px] font-medium transition-opacity duration-150 hover:opacity-90"
                style={{
                  backgroundColor: "var(--btn-primary-bg)",
                  color: "var(--btn-primary-text)",
                }}
              >
                <span>Hiện đáp án</span>
                <Keycap>Space</Keycap>
              </button>
            )
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(
                [
                  { rating: 1 as ReviewRating, label: "Quên", tone: "var(--negative)" },
                  { rating: 2 as ReviewRating, label: "Khó", tone: "var(--text-primary)" },
                  { rating: 3 as ReviewRating, label: "Tốt", tone: "var(--accent)" },
                  { rating: 4 as ReviewRating, label: "Dễ", tone: "var(--positive)" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.rating}
                  type="button"
                  onClick={() => handleGrade(btn.rating)}
                  className="flex cursor-pointer flex-col items-center gap-1 rounded-xl px-3 py-3 transition-colors duration-150 active:scale-[0.99]"
                  style={{
                    backgroundColor: "var(--bg-raised)",
                    border: "1px solid var(--border-hairline)",
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[14px] font-medium" style={{ color: btn.tone }}>
                    <Keycap>{btn.rating}</Keycap>
                    <span>{btn.label}</span>
                  </div>
                  <span className="font-mono-num text-[11px]" style={{ color: "var(--text-muted)" }}>
                    {trackMode === "srs" && intervals ? intervals[btn.rating] : "Tự do"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {queue.length > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadQueue}
            className="flex h-8 cursor-pointer items-center gap-1.5 text-[13px]"
            style={{ color: "var(--text-muted)" }}
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            <span>Tải lại hàng đợi</span>
          </button>
        </div>
      )}
    </div>
  );
}
