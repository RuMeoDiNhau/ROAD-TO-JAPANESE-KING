"use client";

import React, { useEffect, useState } from "react";
import { Check, Flag, Plus, Search, Trash2, Volume2, X } from "lucide-react";
import type { KanjiItem, StudyNoteRecord } from "@/core/types";
import { speakJapanese } from "@/core/audio-tts";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import { KanjiPracticeCanvas } from "@/components/study/KanjiPracticeCanvas";
import { useStudyPreferences } from "@/state/study-preferences";

interface KanjiGridProps {
  items: KanjiItem[];
  showLessonFilter?: boolean;
}

export function KanjiGrid({ items, showLessonFilter = true }: KanjiGridProps) {
  const prefs = useStudyPreferences();
  const [selectedLesson, setSelectedLesson] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedKanji, setSelectedKanji] = useState<KanjiItem | null>(null);
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
  const [notesMap, setNotesMap] = useState<Map<string, StudyNoteRecord>>(new Map());
  const [noteDraft, setNoteDraft] = useState("");
  const [tagsDraft, setTagsDraft] = useState("");

  useEffect(() => {
    let mounted = true;
    const repo = getProgressRepository();
    Promise.all([repo.getAllCards(), repo.getAllNotes()]).then(([cards, notes]) => {
      if (!mounted) return;
      setActiveIds(new Set(cards.map((c) => c.cardId)));
      setNotesMap(new Map(notes.map((n) => [n.cardId, n])));
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedKanji) return;
    const existing = notesMap.get(selectedKanji.id);
    setNoteDraft(existing?.note ?? "");
    setTagsDraft((existing?.tags ?? []).join(", "));
  }, [selectedKanji, notesMap]);

  async function toggleFlagKanji(k: KanjiItem) {
    const existing = notesMap.get(k.id);
    const nextRec: StudyNoteRecord = {
      cardId: k.id,
      note: existing?.note ?? "",
      flagged: !(existing?.flagged ?? false),
      tags: existing?.tags ?? [],
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRec);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRec.note && !nextRec.flagged && nextRec.tags.length === 0) {
        next.delete(k.id);
      } else {
        next.set(k.id, nextRec);
      }
      return next;
    });
  }

  async function saveKanjiNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedKanji) return;
    const existing = notesMap.get(selectedKanji.id);
    const parsedTags = tagsDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const nextRec: StudyNoteRecord = {
      cardId: selectedKanji.id,
      note: noteDraft.trim(),
      flagged: existing?.flagged ?? false,
      tags: parsedTags,
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRec);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRec.note && !nextRec.flagged && nextRec.tags.length === 0) {
        next.delete(selectedKanji.id);
      } else {
        next.set(selectedKanji.id, nextRec);
      }
      return next;
    });
  }

  const filtered = items.filter((k) => {
    const matchLesson = selectedLesson === "all" || k.kanjiLesson === selectedLesson;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      k.character.includes(q) ||
      k.hanViet.toLowerCase().includes(q) ||
      k.meaning.toLowerCase().includes(q) ||
      k.onyomi.toLowerCase().includes(q) ||
      k.kunyomi.toLowerCase().includes(q);
    return matchLesson && matchQ;
  });

  async function activateKanji(k: KanjiItem) {
    await getProgressRepository().activateCards([
      {
        cardId: k.id,
        itemType: "kanji",
        lessonId: k.minnaLessons[0] ?? k.kanjiLesson,
      },
    ]);
    setActiveIds((prev) => new Set(prev).add(k.id));
  }

  async function removeKanji(k: KanjiItem) {
    await getProgressRepository().removeCards([k.id]);
    setActiveIds((prev) => {
      const next = new Set(prev);
      next.delete(k.id);
      return next;
    });
  }

  async function activateFiltered() {
    await getProgressRepository().activateCards(
      filtered.map((k) => ({
        cardId: k.id,
        itemType: "kanji",
        lessonId: k.minnaLessons[0] ?? k.kanjiLesson,
      }))
    );
    setActiveIds((prev) => {
      const next = new Set(prev);
      for (const k of filtered) next.add(k.id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm Kanji, Hán Việt, On hoặc Kun"
            className="h-9 w-full rounded-lg pr-3 pl-9 text-[14px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          />
        </div>

        <button
          type="button"
          onClick={activateFiltered}
          className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-medium transition-opacity duration-150 hover:opacity-90"
          style={{
            backgroundColor: "var(--btn-primary-bg)",
            color: "var(--btn-primary-text)",
          }}
        >
          <Plus size={15} strokeWidth={1.5} />
          <span>Đưa {filtered.length} chữ vào SRS</span>
        </button>
      </div>

      {showLessonFilter && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedLesson("all")}
            className="h-8 cursor-pointer rounded-lg px-3 text-[13px] transition-colors duration-150"
            style={{
              backgroundColor: selectedLesson === "all" ? "var(--bg-raised)" : "transparent",
              color: selectedLesson === "all" ? "var(--text-primary)" : "var(--text-muted)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            Tất cả ({items.length})
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setSelectedLesson(num)}
              className="h-8 cursor-pointer rounded-lg px-3 text-[13px] transition-colors duration-150"
              style={{
                backgroundColor: selectedLesson === num ? "var(--bg-raised)" : "transparent",
                color: selectedLesson === num ? "var(--text-primary)" : "var(--text-muted)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              Bài {num}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8">
        {filtered.map((k) => {
          const isSelected = selectedKanji?.id === k.id;
          const inSrs = activeIds.has(k.id);
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => setSelectedKanji(k)}
              className="flex cursor-pointer flex-col items-center rounded-xl p-3 text-center transition-colors duration-150"
              style={{
                backgroundColor: isSelected ? "var(--bg-raised)" : "var(--bg-card)",
                border: isSelected
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border-hairline)",
              }}
            >
              <div className="flex w-full items-center justify-between text-[11px]" style={{ color: "var(--text-muted)" }}>
                <span className="font-mono-num">{k.stt}</span>
                <div className="flex items-center gap-1">
                  {notesMap.get(k.id)?.flagged && (
                    <Flag size={10} strokeWidth={2} style={{ color: "#b45309" }} />
                  )}
                  {inSrs && (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: "var(--positive)" }}
                      title="Đã có trong SRS"
                    />
                  )}
                </div>
              </div>
              <span className="font-jp mt-1 text-[30px] leading-tight font-normal">
                {k.character}
              </span>
              <span
                className="mt-1.5 text-[12px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                {k.hanViet}
              </span>
              {prefs.showMeaning && (
                <span
                  className="mt-0.5 line-clamp-1 text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {k.meaning}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Kanji Inspector Panel */}
      {selectedKanji && (
        <div
          className="rounded-xl p-6"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-strong)",
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-5">
              <div
                className="font-jp flex h-20 w-20 shrink-0 items-center justify-center rounded-xl text-[46px]"
                style={{
                  backgroundColor: "var(--bg-raised)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                {selectedKanji.character}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[20px] font-medium">{selectedKanji.hanViet}</span>
                  <span className="text-[14px]" style={{ color: "var(--text-secondary)" }}>
                    · {selectedKanji.meaning}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Âm On: </span>
                    <span className="font-jp">{selectedKanji.onyomi}</span>
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Âm Kun: </span>
                    <span className="font-jp">{selectedKanji.kunyomi}</span>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => activateKanji(selectedKanji)}
                    disabled={activeIds.has(selectedKanji.id)}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium disabled:cursor-default"
                    style={{
                      backgroundColor: activeIds.has(selectedKanji.id)
                        ? "var(--positive-soft)"
                        : "var(--btn-primary-bg)",
                      color: activeIds.has(selectedKanji.id)
                        ? "var(--positive)"
                        : "var(--btn-primary-text)",
                    }}
                  >
                    {activeIds.has(selectedKanji.id) ? (
                      <>
                        <Check size={13} strokeWidth={1.5} />
                        <span>Đã có trong SRS</span>
                      </>
                    ) : (
                      <>
                        <Plus size={13} strokeWidth={1.5} />
                        <span>Thêm vào SRS</span>
                      </>
                    )}
                  </button>
                  {activeIds.has(selectedKanji.id) && (
                    <button
                      type="button"
                      onClick={() => removeKanji(selectedKanji)}
                      className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium"
                      style={{
                        backgroundColor: "var(--negative-soft)",
                        color: "var(--negative)",
                      }}
                    >
                      <Trash2 size={13} strokeWidth={1.5} />
                      <span>Xóa khỏi SRS</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleFlagKanji(selectedKanji)}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium"
                    style={{
                      backgroundColor: notesMap.get(selectedKanji.id)?.flagged
                        ? "rgba(217, 119, 6, 0.14)"
                        : "var(--bg-raised)",
                      color: notesMap.get(selectedKanji.id)?.flagged
                        ? "#b45309"
                        : "var(--text-secondary)",
                    }}
                  >
                    <Flag size={13} strokeWidth={1.5} />
                    <span>{notesMap.get(selectedKanji.id)?.flagged ? "Đã gắn cờ" : "Gắn cờ"}</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              aria-label="Đóng chi tiết Kanji"
              onClick={() => setSelectedKanji(null)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg"
              style={{ color: "var(--text-muted)" }}
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          {/* Examples + Personal Note + Practice Canvas */}
          <div
            className="mt-5 grid grid-cols-1 gap-6 border-t pt-5 md:grid-cols-[1fr_220px]"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
                  Từ vựng ví dụ trong Minna no Nihongo
                </div>
                <ul className="space-y-1.5 text-[14px]">
                  {selectedKanji.examples.map((ex, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-2">
                      <span className="font-jp">{ex}</span>
                      <button
                        type="button"
                        aria-label="Nghe ví dụ"
                        onClick={() => speakJapanese(ex.split("(")[0].trim(), prefs.ttsRate)}
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <Volume2 size={14} strokeWidth={1.5} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <form onSubmit={saveKanjiNote} className="space-y-2 pt-2">
                <div className="text-[12px] font-medium" style={{ color: "var(--text-secondary)" }}>
                  Ghi chú cá nhân & Tag (câu chuyện bộ thủ / mẹo nhớ)
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ghi chú mẹo nhớ chữ Hán này..."
                    className="h-8 min-w-[200px] flex-1 rounded-lg px-2.5 text-[13px]"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  />
                  <input
                    type="text"
                    value={tagsDraft}
                    onChange={(e) => setTagsDraft(e.target.value)}
                    placeholder="Tag (vd: de-nham, bo-nhan)"
                    className="h-8 w-44 rounded-lg px-2.5 text-[13px]"
                    style={{
                      backgroundColor: "var(--bg-page)",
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
                    Lưu
                  </button>
                </div>
              </form>
            </div>

            <KanjiPracticeCanvas character={selectedKanji.character} />
          </div>
        </div>
      )}
    </div>
  );
}
