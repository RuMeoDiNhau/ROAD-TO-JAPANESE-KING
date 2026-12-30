"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Search, Trash2, Volume2 } from "lucide-react";
import type { VocabItem } from "@/core/types";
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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getProgressRepository()
      .getAllCards()
      .then((cards) => {
        if (!mounted) return;
        setActiveIds(new Set(cards.map((c) => c.cardId)));
      });
    return () => {
      mounted = false;
    };
  }, [lessonId]);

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
              <th className="w-32 px-4 py-2.5 text-right font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const inSrs = activeIds.has(item.id);
              return (
                <tr
                  key={item.id}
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
                    {item.kana}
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
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
