"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as wanakana from "wanakana";
import {
  AlertTriangle,
  ArrowLeftRight,
  Flag,
  RotateCcw,
  StickyNote,
  Volume2,
} from "lucide-react";
import {
  getKanjiById,
  getVocabById,
  LESSONS,
  VOCAB_LIST,
} from "@/core/content";
import { speakJapanese } from "@/core/audio-tts";
import { gradeVocabTypingDetailed } from "@/core/quiz-grader";
import {
  playCompleteSfx,
  playCorrectSfx,
  playFlipSfx,
  playWrongSfx,
} from "@/core/sound-fx";
import {
  getMemoryLevel,
  previewIntervals,
  scheduleNextReview,
} from "@/core/srs-engine";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type {
  MemoryLevel,
  ReviewRating,
  SrsCardRecord,
  StudyNoteRecord,
} from "@/core/types";
import { Keycap } from "@/components/ui/Keycap";
import {
  type AutoPlayDelayMs,
  useStudyPreferences,
} from "@/state/study-preferences";

type SessionMode = "flashcard" | "typing";
type TrackMode = "srs" | "practice";
type ScopeFilter = "due" | "flagged" | `tag:${string}` | `level:${MemoryLevel}`;

export function ReviewWorkbench() {
  const prefs = useStudyPreferences();
  const [queue, setQueue] = useState<SrsCardRecord[]>([]);
  const [notesMap, setNotesMap] = useState<Map<string, StudyNoteRecord>>(new Map());
  const [allTags, setAllTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<SessionMode>("flashcard");
  const [trackMode, setTrackMode] = useState<TrackMode>("srs");
  const [lessonFilter, setLessonFilter] = useState<number | "all">("all");
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("due");
  const [flipped, setFlipped] = useState(false);
  const [typingInput, setTypingInput] = useState("");
  const [typingResult, setTypingResult] = useState<
    "idle" | "correct" | "wrong" | "near_miss"
  >("idle");
  const [completedCount, setCompletedCount] = useState(0);
  const [ghostCount, setGhostCount] = useState(0);
  const [totalDurationMs, setTotalDurationMs] = useState(0);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [tagsDraft, setTagsDraft] = useState("");

  const cardShownAtRef = useRef<number>(Date.now());

  // Read optional ?level=1..5 query param on mount (static-export safe)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const lvl = Number(params.get("level"));
    if (lvl >= 1 && lvl <= 5) {
      setScopeFilter(`level:${lvl as MemoryLevel}`);
      setTrackMode("practice");
    }
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const repo = getProgressRepository();
    const lessonId = lessonFilter === "all" ? undefined : lessonFilter;
    const [allNotes, dueCards, allCards] = await Promise.all([
      repo.getAllNotes(),
      repo.getDueCards(new Date(), lessonId),
      repo.getAllCards(),
    ]);

    const nMap = new Map<string, StudyNoteRecord>();
    const tagSet = new Set<string>();
    for (const n of allNotes) {
      nMap.set(n.cardId, n);
      for (const t of n.tags) tagSet.add(t);
    }
    setNotesMap(nMap);
    setAllTags(Array.from(tagSet).sort());

    const lessonFilteredAll =
      lessonId !== undefined
        ? allCards.filter((c) => c.lessonId === lessonId)
        : allCards;

    let selected: SrsCardRecord[] = dueCards;
    if (scopeFilter === "flagged") {
      selected = lessonFilteredAll.filter((c) => nMap.get(c.cardId)?.flagged);
    } else if (scopeFilter.startsWith("tag:")) {
      const targetTag = scopeFilter.slice(4);
      selected = lessonFilteredAll.filter((c) =>
        nMap.get(c.cardId)?.tags.includes(targetTag)
      );
    } else if (scopeFilter.startsWith("level:")) {
      const targetLevel = Number(scopeFilter.slice(6)) as MemoryLevel;
      selected = lessonFilteredAll.filter((c) => getMemoryLevel(c) === targetLevel);
    }

    setQueue(selected);
    setFlipped(false);
    setTypingInput("");
    setTypingResult("idle");
    setNoteOpen(false);
    cardShownAtRef.current = Date.now();
    setLoading(false);
  }, [lessonFilter, scopeFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const currentCard = queue[0];
  const vocabItem =
    currentCard?.itemType === "vocab" ? getVocabById(currentCard.cardId) : undefined;
  const kanjiItem =
    currentCard?.itemType === "kanji" ? getKanjiById(currentCard.cardId) : undefined;
  const currentNote = currentCard ? notesMap.get(currentCard.cardId) : undefined;

  useEffect(() => {
    if (!currentCard) return;
    cardShownAtRef.current = Date.now();
    setNoteDraft(currentNote?.note ?? "");
    setTagsDraft((currentNote?.tags ?? []).join(", "));
  }, [currentCard?.cardId, currentNote]);

  const intervals = currentCard ? previewIntervals(currentCard, new Date()) : null;

  const handleSpeakCurrent = useCallback(() => {
    if (vocabItem) speakJapanese(vocabItem.kana, prefs.ttsRate);
    else if (kanjiItem) {
      speakJapanese(
        kanjiItem.kunyomi !== "—" ? kanjiItem.kunyomi : kanjiItem.onyomi,
        prefs.ttsRate
      );
    }
  }, [vocabItem, kanjiItem, prefs.ttsRate]);

  // CollaNote-inspired Auto-Play Audio with configurable delay
  useEffect(() => {
    if (!currentCard || prefs.autoPlayDelayMs === null) return;
    const shouldPlay =
      mode === "flashcard"
        ? prefs.reviewDirection === "jp-to-vi"
          ? !flipped
          : flipped
        : flipped;
    if (!shouldPlay) return;

    const timer = window.setTimeout(() => {
      handleSpeakCurrent();
    }, prefs.autoPlayDelayMs);
    return () => window.clearTimeout(timer);
  }, [
    currentCard?.cardId,
    flipped,
    mode,
    prefs.autoPlayDelayMs,
    prefs.reviewDirection,
    handleSpeakCurrent,
  ]);

  const handleToggleFlag = useCallback(async () => {
    if (!currentCard) return;
    const existing = notesMap.get(currentCard.cardId);
    const nextRecord: StudyNoteRecord = {
      cardId: currentCard.cardId,
      note: existing?.note ?? "",
      flagged: !(existing?.flagged ?? false),
      tags: existing?.tags ?? [],
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRecord);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRecord.note && !nextRecord.flagged && nextRecord.tags.length === 0) {
        next.delete(currentCard.cardId);
      } else {
        next.set(currentCard.cardId, nextRecord);
      }
      return next;
    });
  }, [currentCard, notesMap]);

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!currentCard) return;
    const parsedTags = tagsDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const nextRecord: StudyNoteRecord = {
      cardId: currentCard.cardId,
      note: noteDraft.trim(),
      flagged: currentNote?.flagged ?? false,
      tags: parsedTags,
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRecord);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRecord.note && !nextRecord.flagged && nextRecord.tags.length === 0) {
        next.delete(currentCard.cardId);
      } else {
        next.set(currentCard.cardId, nextRecord);
      }
      return next;
    });
    setAllTags((prev) => Array.from(new Set([...prev, ...parsedTags])).sort());
    setNoteOpen(false);
  }

  const handleGrade = useCallback(
    async (rating: ReviewRating) => {
      if (!currentCard) return;
      const now = new Date();
      const durationMs = Math.min(120000, Math.max(0, Date.now() - cardShownAtRef.current));
      const repo = getProgressRepository();

      if (rating >= 3) playCorrectSfx(prefs.soundFxEnabled);
      else playWrongSfx(prefs.soundFxEnabled);

      let willFinish = false;
      if (trackMode === "srs") {
        const updated = scheduleNextReview(currentCard, rating, now);
        await repo.saveReview(updated, {
          cardId: currentCard.cardId,
          rating,
          mode,
          isCorrect: rating >= 3,
          durationMs,
          reviewedAt: now.toISOString(),
        });

        setQueue((prev) => {
          const rest = prev.slice(1);
          if (rating === 1) {
            setGhostCount((g) => g + 1);
            return [...rest, updated];
          }
          if (rest.length === 0) willFinish = true;
          return rest;
        });
      } else {
        await repo.recordPracticeReview({
          cardId: currentCard.cardId,
          rating,
          mode: "practice",
          isCorrect: rating >= 3,
          durationMs,
          reviewedAt: now.toISOString(),
        });
        setQueue((prev) => {
          const rest = prev.slice(1);
          if (rest.length === 0) willFinish = true;
          return rest;
        });
      }

      if (willFinish) playCompleteSfx(prefs.soundFxEnabled);
      setCompletedCount((c) => c + 1);
      setTotalDurationMs((d) => d + durationMs);
      setFlipped(false);
      setTypingInput("");
      setTypingResult("idle");
      setNoteOpen(false);
    },
    [currentCard, mode, trackMode, prefs.soundFxEnabled]
  );

  // Keyboard-first workflow: Space flip, 1-4 grade, R speak, F flag, N note
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!currentCard) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space" && mode === "flashcard") {
        e.preventDefault();
        setFlipped((f) => {
          playFlipSfx(prefs.soundFxEnabled);
          return !f;
        });
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        handleSpeakCurrent();
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        handleToggleFlag();
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setNoteOpen((o) => !o);
      } else if (flipped && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        handleGrade(Number(e.key) as ReviewRating);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    currentCard,
    flipped,
    mode,
    handleGrade,
    handleSpeakCurrent,
    handleToggleFlag,
    prefs.soundFxEnabled,
  ]);

  function handleTypingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentCard) return;
    if (vocabItem) {
      const detail = gradeVocabTypingDetailed(
        typingInput,
        vocabItem.kana,
        vocabItem.kanji
      );
      if (detail.isCorrect) {
        setTypingResult("correct");
        playCorrectSfx(prefs.soundFxEnabled);
      } else if (detail.nearMiss) {
        setTypingResult("near_miss");
        playWrongSfx(prefs.soundFxEnabled);
      } else {
        setTypingResult("wrong");
        playWrongSfx(prefs.soundFxEnabled);
      }
    } else if (kanjiItem) {
      const ok =
        typingInput.trim() === kanjiItem.character ||
        kanjiItem.hanViet.toLowerCase() === typingInput.trim().toLowerCase();
      setTypingResult(ok ? "correct" : "wrong");
      if (ok) playCorrectSfx(prefs.soundFxEnabled);
      else playWrongSfx(prefs.soundFxEnabled);
    }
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

  const avgSec =
    completedCount > 0 ? (totalDurationMs / completedCount / 1000).toFixed(1) : null;

  const isViToJp = prefs.reviewDirection === "vi-to-jp";

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Ôn tập SRS</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            FSRS kết hợp đảo chiều thẻ, tự phát âm thanh, ghi chú & lọc theo cấp độ / tag
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scopeFilter}
            onChange={(e) => {
              const val = e.target.value as ScopeFilter;
              setScopeFilter(val);
              if (val !== "due") setTrackMode("practice");
            }}
            className="h-9 rounded-lg px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <option value="due">Thẻ đến hạn SRS</option>
            <option value="flagged">Chỉ thẻ gắn cờ</option>
            {([1, 2, 3, 4, 5] as MemoryLevel[]).map((lvl) => (
              <option key={lvl} value={`level:${lvl}`}>
                Trí nhớ Cấp {lvl}
              </option>
            ))}
            {allTags.map((t) => (
              <option key={t} value={`tag:${t}`}>
                Tag: #{t}
              </option>
            ))}
          </select>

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
            <option value="all">Tất cả bài</option>
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Bài {l.id}
              </option>
            ))}
          </select>

          {/* Swap Front/Back (CollaNote) */}
          {mode === "flashcard" && (
            <button
              type="button"
              onClick={() => {
                prefs.toggleReviewDirection();
                setFlipped(false);
              }}
              title="Đảo chiều mặt trước / mặt sau"
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium"
              style={{
                backgroundColor: isViToJp ? "var(--accent-soft)" : "var(--bg-card)",
                color: isViToJp ? "var(--accent)" : "var(--text-primary)",
                border: isViToJp
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border-hairline)",
              }}
            >
              <ArrowLeftRight size={14} strokeWidth={1.5} />
              <span>{isViToJp ? "Việt → Nhật" : "Nhật → Việt"}</span>
            </button>
          )}

          {/* Auto-play delay (CollaNote) */}
          <select
            aria-label="Tự động phát âm thanh"
            value={prefs.autoPlayDelayMs === null ? "off" : String(prefs.autoPlayDelayMs)}
            onChange={(e) => {
              const v = e.target.value;
              prefs.setAutoPlayDelayMs(
                v === "off" ? null : (Number(v) as AutoPlayDelayMs)
              );
            }}
            className="h-9 rounded-lg px-2.5 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <option value="off">Auto-play: Tắt</option>
            <option value="0">Auto-play: 0s</option>
            <option value="500">Auto-play: 0.5s</option>
            <option value="1000">Auto-play: 1s</option>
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
        <div className="flex flex-wrap items-center gap-5">
          <span>
            Còn lại: <strong style={{ color: "var(--text-primary)" }}>{queue.length}</strong>
          </span>
          <span>
            Đã ôn: <strong style={{ color: "var(--text-primary)" }}>{completedCount}</strong>
          </span>
          <span>
            Thẻ quên: <strong style={{ color: "var(--accent)" }}>{ghostCount}</strong>
          </span>
          {avgSec && (
            <span>
              Tốc độ TB: <strong style={{ color: "var(--text-primary)" }}>{avgSec}s/thẻ</strong>
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[12px]" style={{ color: "var(--text-muted)" }}>
          <span className="inline-flex items-center gap-1">
            <Keycap>Space</Keycap> Lật
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>1</Keycap>–<Keycap>4</Keycap> Chấm
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>R</Keycap> Nghe
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>F</Keycap> Cờ
          </span>
          <span className="inline-flex items-center gap-1">
            <Keycap>N</Keycap> Ghi chú
          </span>
        </div>
      </div>

      {/* Main Study Stage */}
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
          <div className="text-[18px] font-medium">Không còn thẻ trong bộ lọc này</div>
          <p className="mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Bạn đã hoàn thành toàn bộ hàng đợi hiện tại, hoặc chưa có thẻ nào khớp bộ lọc.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {scopeFilter !== "due" && (
              <button
                type="button"
                onClick={() => {
                  setScopeFilter("due");
                  setTrackMode("srs");
                }}
                className="h-9 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium"
                style={{
                  backgroundColor: "var(--btn-primary-bg)",
                  color: "var(--btn-primary-text)",
                }}
              >
                Quay lại thẻ đến hạn SRS
              </button>
            )}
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
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]" style={{ color: "var(--text-muted)" }}>
            <span className="font-mono-num">
              {currentCard.itemType === "vocab" ? "Từ vựng" : "Chữ Hán"} · Bài {currentCard.lessonId} · Cấp {getMemoryLevel(currentCard)}
              {currentCard.mistakeCount > 0 ? ` · Sai ${currentCard.mistakeCount}` : ""}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleFlag}
                title="Gắn cờ hay nhầm (F)"
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[12px]"
                style={{
                  backgroundColor: currentNote?.flagged
                    ? "rgba(217, 119, 6, 0.14)"
                    : "var(--bg-raised)",
                  color: currentNote?.flagged ? "#b45309" : "var(--text-secondary)",
                }}
              >
                <Flag size={13} strokeWidth={1.5} />
                <span>{currentNote?.flagged ? "Đã gắn cờ" : "Gắn cờ"}</span>
              </button>
              <button
                type="button"
                onClick={() => setNoteOpen((o) => !o)}
                title="Ghi chú & Tag cá nhân (N)"
                className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[12px]"
                style={{
                  backgroundColor:
                    currentNote?.note || (currentNote?.tags.length ?? 0) > 0
                      ? "var(--accent-soft)"
                      : "var(--bg-raised)",
                  color:
                    currentNote?.note || (currentNote?.tags.length ?? 0) > 0
                      ? "var(--accent)"
                      : "var(--text-secondary)",
                }}
              >
                <StickyNote size={13} strokeWidth={1.5} />
                <span>Ghi chú</span>
              </button>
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
                <Keycap>R</Keycap>
              </button>
            </div>
          </div>

          {/* Inline Note & Tag Editor */}
          {noteOpen && (
            <form
              onSubmit={handleSaveNote}
              className="mt-4 space-y-2.5 rounded-xl p-3.5 text-[13px]"
              style={{
                backgroundColor: "var(--bg-page)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <textarea
                rows={2}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Ghi chú mẹo nhớ, bẫy trợ từ hoặc ví dụ cá nhân..."
                className="w-full rounded-lg p-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-card)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-hairline)",
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={tagsDraft}
                  onChange={(e) => setTagsDraft(e.target.value)}
                  placeholder="Tag (cách nhau bằng dấu phẩy, vd: hay-nham, nhom-2)"
                  className="h-8 min-w-[200px] flex-1 rounded-lg px-2.5 text-[12px]"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                  }}
                />
                <button
                  type="submit"
                  className="h-8 cursor-pointer rounded-lg px-3 text-[12px] font-medium"
                  style={{
                    backgroundColor: "var(--btn-primary-bg)",
                    color: "var(--btn-primary-text)",
                  }}
                >
                  Lưu ghi chú
                </button>
              </div>
            </form>
          )}

          {/* Prompt Surface */}
          <div className="my-10 text-center">
            {mode === "flashcard" ? (
              <>
                {!isViToJp ? (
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
                  /* Swapped: Vietnamese -> Japanese */
                  <>
                    <div className="text-[28px] leading-snug font-medium">
                      {vocabItem
                        ? vocabItem.meaning
                        : `${kanjiItem?.hanViet} (${kanjiItem?.meaning})`}
                    </div>
                    {flipped && (
                      <div
                        className="mt-6 border-t pt-6"
                        style={{ borderColor: "var(--border-hairline)" }}
                      >
                        {vocabItem ? (
                          <>
                            <div className="font-jp text-[34px]" style={{ color: "var(--accent)" }}>
                              {vocabItem.kana}
                            </div>
                            {vocabItem.kanji && (
                              <div className="font-jp mt-1 text-[20px]" style={{ color: "var(--text-primary)" }}>
                                {vocabItem.kanji}
                              </div>
                            )}
                          </>
                        ) : (
                          kanjiItem && (
                            <>
                              <div className="font-jp text-[48px]" style={{ color: "var(--accent)" }}>
                                {kanjiItem.character}
                              </div>
                              <div className="font-jp mt-2 text-[14px]" style={{ color: "var(--text-secondary)" }}>
                                On: {kanjiItem.onyomi} · Kun: {kanjiItem.kunyomi}
                              </div>
                            </>
                          )
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* Display saved personal note when flipped */}
                {flipped && currentNote?.note && (
                  <div
                    className="mx-auto mt-5 max-w-md rounded-lg px-3.5 py-2 text-left text-[13px]"
                    style={{
                      backgroundColor: "var(--bg-raised)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <strong style={{ color: "var(--text-primary)" }}>Ghi chú: </strong>
                    {currentNote.note}
                  </div>
                )}
              </>
            ) : (
              /* Typing mode: show Vietnamese meaning -> type Romaji/Kana */
              <div className="space-y-5">
                <div className="text-[24px] font-medium">
                  {vocabItem
                    ? vocabItem.meaning
                    : `${kanjiItem?.hanViet} (${kanjiItem?.meaning})`}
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
                          : typingResult === "near_miss"
                          ? "1px solid #d97706"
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
                    className="mx-auto max-w-md space-y-2 rounded-xl p-4 text-[15px]"
                    style={{
                      backgroundColor:
                        typingResult === "correct"
                          ? "var(--positive-soft)"
                          : typingResult === "near_miss"
                          ? "rgba(217, 119, 6, 0.12)"
                          : "var(--negative-soft)",
                    }}
                  >
                    {typingResult === "near_miss" && (
                      <div
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium"
                        style={{ color: "#b45309" }}
                      >
                        <AlertTriangle size={14} strokeWidth={1.5} />
                        <span>Gần đúng (sai 1 ký tự) — bạn tự chọn mức chấm bên dưới</span>
                      </div>
                    )}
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
                onClick={() => {
                  playFlipSfx(prefs.soundFxEnabled);
                  setFlipped(true);
                }}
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
