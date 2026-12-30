"use client";

import React, { useEffect, useState } from "react";
import { Check, Flag, Plus, Search, StickyNote, Trash2, Volume2 } from "lucide-react";
import type { StudyNoteRecord, VocabItem } from "@/core/types";
import { speakJapanese } from "@/core/audio-tts";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import { useStudyPreferences } from "@/state/study-preferences";

interface VocabTableProps {
  lessonId: number;
  items: VocabItem[];
}

export function VocabTable({ lessonId, items }: VocabTableProps) {
  const prefs = useStudyPreferences();
  const [query, setQuery] = useState("");
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
  const [notesMap, setNotesMap] = useState<Map<string, StudyNoteRecord>>(new Map());
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [tagsDraft, setTagsDraft] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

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
  }, [lessonId]);

  async function handleToggleFlag(item: VocabItem) {
    const existing = notesMap.get(item.id);
    const nextRec: StudyNoteRecord = {
      cardId: item.id,
      note: existing?.note ?? "",
      flagged: !(existing?.flagged ?? false),
      tags: existing?.tags ?? [],
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRec);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRec.note && !nextRec.flagged && nextRec.tags.length === 0) {
        next.delete(item.id);
      } else {
        next.set(item.id, nextRec);
      }
      return next;
    });
  }

  function openNoteEditor(item: VocabItem) {
    if (editingNoteId === item.id) {
      setEditingNoteId(null);
      return;
    }
    const existing = notesMap.get(item.id);
    setNoteDraft(existing?.note ?? "");
    setTagsDraft((existing?.tags ?? []).join(", "));
    setEditingNoteId(item.id);
  }

  async function saveInlineNote(item: VocabItem) {
    const existing = notesMap.get(item.id);
    const parsedTags = tagsDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const nextRec: StudyNoteRecord = {
      cardId: item.id,
      note: noteDraft.trim(),
      flagged: existing?.flagged ?? false,
      tags: parsedTags,
      updatedAt: new Date().toISOString(),
    };
    await getProgressRepository().upsertNote(nextRec);
    setNotesMap((prev) => {
      const next = new Map(prev);
      if (!nextRec.note && !nextRec.flagged && nextRec.tags.length === 0) {
        next.delete(item.id);
      } else {
        next.set(item.id, nextRec);
      }
      return next;
    });
    setEditingNoteId(null);
  }

  const filtered = items.filter((it) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      it.kana.toLowerCase().includes(q) ||
      it.kanji.toLowerCase().includes(q) ||
      it.meaning.toLowerCase().includes(q)
    );
  });

  const activeCountInLesson = items.filter((i) => activeIds.has(i.id)).length;

  async function handleActivateAll() {
    const repo = getProgressRepository();
    const added = await repo.activateCards(
      items.map((it) => ({ cardId: it.id, itemType: "vocab", lessonId }))
    );
    setActiveIds((prev) => {
      const next = new Set(prev);
      for (const it of items) next.add(it.id);
      return next;
    });
    setStatusMsg(
      added > 0
        ? `Đã thêm ${added} từ vào hàng đợi SRS`
        : "Toàn bộ từ bài này đã nằm trong SRS"
    );
  }

  async function handleActivateSingle(item: VocabItem) {
    const repo = getProgressRepository();
    await repo.activateCards([
      { cardId: item.id, itemType: "vocab", lessonId: item.lessonId },
    ]);
    setActiveIds((prev) => new Set(prev).add(item.id));
  }

  async function handleRemoveSingle(item: VocabItem) {
    const repo = getProgressRepository();
    await repo.removeCards([item.id]);
    setActiveIds((prev) => {
      const next = new Set(prev);
      next.delete(item.id);
      return next;
    });
  }

  async function handleRemoveAll() {
    const repo = getProgressRepository();
    const removed = await repo.removeCards(items.map((it) => it.id));
    setActiveIds((prev) => {
      const next = new Set(prev);
      for (const it of items) next.delete(it.id);
      return next;
    });
    setStatusMsg(
      removed > 0
        ? `Đã xóa ${removed} từ bài này khỏi hàng đợi SRS`
        : "Chưa có từ nào trong bài nằm trong SRS"
    );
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
            placeholder="Tìm từ trong bài"
            className="h-9 w-full rounded-lg pr-3 pl-9 text-[14px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num mr-1 text-[13px]" style={{ color: "var(--text-muted)" }}>
            SRS: {activeCountInLesson}/{items.length}
          </span>
          {activeCountInLesson > 0 && (
            <button
              type="button"
              onClick={handleRemoveAll}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: "var(--negative-soft)",
                color: "var(--negative)",
                border: "1px solid var(--border-hairline)",
              }}
            >
              <Trash2 size={14} strokeWidth={1.5} />
              <span>Xóa cả bài</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleActivateAll}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-medium transition-opacity duration-150 hover:opacity-90 active:scale-[0.99]"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            <Plus size={15} strokeWidth={1.5} />
            <span>Đưa cả bài vào SRS</span>
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className="rounded-lg px-3 py-2 text-[13px]"
          style={{
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent)",
          }}
        >
          {statusMsg}
        </div>
      )}

      <div
        className="overflow-x-auto rounded-xl"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <table className="w-full border-collapse text-left text-[14px]">
          <thead>
            <tr
              style={{
                backgroundColor: "var(--bg-raised)",
                borderBottom: "1px solid var(--border-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <th className="w-12 px-4 py-2.5 font-medium">#</th>
              <th className="px-4 py-2.5 font-medium">Hiragana / Katakana</th>
              {prefs.showKanji && <th className="px-4 py-2.5 font-medium">Chữ Hán</th>}
              {prefs.showMeaning && <th className="px-4 py-2.5 font-medium">Nghĩa tiếng Việt</th>}
              <th className="w-44 px-4 py-2.5 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const inSrs = activeIds.has(item.id);
              const noteRec = notesMap.get(item.id);
              const isEditing = editingNoteId === item.id;
              return (
                <React.Fragment key={item.id}>
                <tr
                  className="transition-colors duration-150"
                  style={{ borderBottom: "1px solid var(--border-hairline)" }}
                >
                  <td
                    className="font-mono-num px-4 py-3 text-[12px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.stt}
                  </td>
                  <td className="font-jp px-4 py-3 text-[15px] font-medium">
                    <div>{item.kana}</div>
                    {noteRec && (noteRec.note || noteRec.tags.length > 0) && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-sans text-[11px]" style={{ color: "var(--text-muted)" }}>
                        {noteRec.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded px-1.5 py-0.5"
                            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                          >
                            #{t}
                          </span>
                        ))}
                        {noteRec.note && <span className="truncate max-w-[240px]">{noteRec.note}</span>}
                      </div>
                    )}
                  </td>
                  {prefs.showKanji && (
                    <td
                      className="font-jp px-4 py-3 text-[15px]"
                      style={{ color: item.kanji ? "var(--text-primary)" : "var(--text-muted)" }}
                    >
                      {item.kanji || "—"}
                    </td>
                  )}
                  {prefs.showMeaning && (
                    <td className="px-4 py-3" style={{ color: "var(--text-secondary)" }}>
                      {item.meaning}
                    </td>
                  )}
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Gắn cờ ${item.kana}`}
                        title="Gắn cờ hay nhầm"
                        onClick={() => handleToggleFlag(item)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150"
                        style={{
                          backgroundColor: noteRec?.flagged
                            ? "rgba(217, 119, 6, 0.14)"
                            : "var(--bg-raised)",
                          color: noteRec?.flagged ? "#b45309" : "var(--text-secondary)",
                        }}
                      >
                        <Flag size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Ghi chú ${item.kana}`}
                        title="Ghi chú & Tag cá nhân"
                        onClick={() => openNoteEditor(item)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150"
                        style={{
                          backgroundColor:
                            noteRec?.note || (noteRec?.tags.length ?? 0) > 0
                              ? "var(--accent-soft)"
                              : "var(--bg-raised)",
                          color:
                            noteRec?.note || (noteRec?.tags.length ?? 0) > 0
                              ? "var(--accent)"
                              : "var(--text-secondary)",
                        }}
                      >
                        <StickyNote size={13} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Nghe ${item.kana}`}
                        onClick={() => speakJapanese(item.kana, prefs.ttsRate)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <Volume2 size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label={inSrs ? "Đã có trong SRS" : "Thêm vào SRS"}
                        disabled={inSrs}
                        onClick={() => handleActivateSingle(item)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 disabled:cursor-default"
                        style={{
                          backgroundColor: inSrs ? "var(--positive-soft)" : "var(--bg-raised)",
                          color: inSrs ? "var(--positive)" : "var(--text-secondary)",
                        }}
                      >
                        {inSrs ? <Check size={14} strokeWidth={1.5} /> : <Plus size={14} strokeWidth={1.5} />}
                      </button>
                      {inSrs && (
                        <button
                          type="button"
                          aria-label={`Xóa ${item.kana} khỏi SRS`}
                          title="Xóa khỏi SRS"
                          onClick={() => handleRemoveSingle(item)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150"
                          style={{
                            backgroundColor: "var(--negative-soft)",
                            color: "var(--negative)",
                          }}
                        >
                          <Trash2 size={14} strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {isEditing && (
                  <tr style={{ backgroundColor: "var(--bg-page)", borderBottom: "1px solid var(--border-hairline)" }}>
                    <td colSpan={5} className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Ghi chú cá nhân / mẹo nhớ..."
                          className="h-8 min-w-[200px] flex-1 rounded-lg px-2.5 text-[13px]"
                          style={{
                            backgroundColor: "var(--bg-card)",
                            color: "var(--text-primary)",
                            border: "1px solid var(--border-hairline)",
                          }}
                        />
                        <input
                          type="text"
                          value={tagsDraft}
                          onChange={(e) => setTagsDraft(e.target.value)}
                          placeholder="Tag (vd: hay-nham, bai-5)"
                          className="h-8 w-52 rounded-lg px-2.5 text-[13px]"
                          style={{
                            backgroundColor: "var(--bg-card)",
                            color: "var(--text-primary)",
                            border: "1px solid var(--border-hairline)",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => saveInlineNote(item)}
                          className="h-8 cursor-pointer rounded-lg px-3 text-[12px] font-medium"
                          style={{
                            backgroundColor: "var(--btn-primary-bg)",
                            color: "var(--btn-primary-text)",
                          }}
                        >
                          Lưu
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
