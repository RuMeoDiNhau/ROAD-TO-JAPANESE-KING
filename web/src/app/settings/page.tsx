"use client";

import React, { useRef, useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import { LESSONS, VOCAB_LIST } from "@/core/content";
import { buildAnkiExportText, type AnkiCardMode } from "@/core/anki-exporter";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type { BackupPayload } from "@/core/types";
import { type AutoPlayDelayMs, useStudyPreferences } from "@/state/study-preferences";

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function SettingsPage() {
  const prefs = useStudyPreferences();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ankiMinLesson, setAnkiMinLesson] = useState(1);
  const [ankiMaxLesson, setAnkiMaxLesson] = useState(LESSONS.length);
  const [ankiMode, setAnkiMode] = useState<AnkiCardMode>("kanji_front");
  const [confirmReset, setConfirmReset] = useState(false);

  async function handleExportJson() {
    setError(null);
    const payload = await getProgressRepository().exportBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerDownload(
      `minna-master-backup-${dateStamp}.json`,
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
    setNotice(
      `Đã xuất bản sao lưu v2 gồm ${payload.srsCards.length} thẻ SRS, ${payload.studyNotes.length} ghi chú và ${payload.mistakeQueue.length} câu sai`
    );
  }

  async function handleImportJson(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    setNotice(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await getProgressRepository().importBackup(parsed);
      setNotice(
        `Khôi phục thành công (v${parsed.schemaVersion}): ${parsed.srsCards.length} thẻ SRS và ${parsed.dailyActivity.length} ngày học`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không đọc được file sao lưu JSON"
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleExportAnki() {
    const safeMin = Math.min(ankiMinLesson, ankiMaxLesson);
    const safeMax = Math.max(ankiMinLesson, ankiMaxLesson);
    const selected = VOCAB_LIST.filter(
      (v) => v.lessonId >= safeMin && v.lessonId <= safeMax
    );
    const txt = buildAnkiExportText(
      selected,
      ankiMode,
      `Minna no Nihongo::Bai ${safeMin}-${safeMax}`
    );
    triggerDownload(
      `anki_import_bai_${safeMin}_den_${safeMax}.txt`,
      txt,
      "text/plain;charset=utf-8"
    );
    setNotice(`Đã xuất ${selected.length} thẻ từ vựng chuẩn Anki (.txt)`);
  }

  async function handleResetAll() {
    await getProgressRepository().resetAll();
    setConfirmReset(false);
    setNotice("Đã xóa toàn bộ tiến độ học trong IndexedDB");
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-[28px] leading-[1.15] font-normal">Sao lưu, Anki & Cài đặt</h1>
        <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
          Quản lý dữ liệu IndexedDB trên máy cục bộ và xuất bộ thẻ tương thích Anki
        </p>
      </div>

      {notice && (
        <div
          className="rounded-xl px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--positive-soft)",
            color: "var(--positive)",
            border: "1px solid var(--positive)",
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-[13px]"
          style={{
            backgroundColor: "var(--negative-soft)",
            color: "var(--negative)",
            border: "1px solid var(--negative)",
          }}
        >
          {error}
        </div>
      )}

      {/* Backup & Restore */}
      <section
        className="space-y-4 rounded-xl p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div>
          <h2 className="text-[16px] font-medium">Sao lưu & khôi phục tiến độ (JSON)</h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            Toàn bộ lịch SRS, lịch sử ôn tập, điểm bài tập và chuỗi ngày học đang lưu trong IndexedDB của trình duyệt. Hãy xuất file JSON định kỳ để tránh mất dữ liệu khi dọn trình duyệt.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            <Download size={15} strokeWidth={1.5} />
            <span>Tải file sao lưu (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--bg-raised)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-strong)",
            }}
          >
            <Upload size={15} strokeWidth={1.5} />
            <span>Khôi phục từ file (.json)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </section>

      {/* Anki Export */}
      <section
        className="space-y-4 rounded-xl p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div>
          <h2 className="text-[16px] font-medium">Xuất bộ thẻ sang Anki (.txt)</h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            Tạo file Tab-separated có sẵn header `#html:true` và tag từng bài để import trực tiếp bằng Ctrl+Shift+I trong Anki Desktop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[13px]">
          <select
            value={ankiMinLesson}
            onChange={(e) => setAnkiMinLesson(Number(e.target.value))}
            className="h-9 rounded-lg px-3"
            style={{
              backgroundColor: "var(--bg-page)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Từ Bài {l.id}
              </option>
            ))}
          </select>

          <select
            value={ankiMaxLesson}
            onChange={(e) => setAnkiMaxLesson(Number(e.target.value))}
            className="h-9 rounded-lg px-3"
            style={{
              backgroundColor: "var(--bg-page)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Đến Bài {l.id}
              </option>
            ))}
          </select>

          <select
            value={ankiMode}
            onChange={(e) => setAnkiMode(e.target.value as AnkiCardMode)}
            className="h-9 rounded-lg px-3"
            style={{
              backgroundColor: "var(--bg-page)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <option value="kanji_front">Mặt trước: Kanji → Mặt sau: Kana + Nghĩa</option>
            <option value="jp_front">Mặt trước: Kana + Kanji → Mặt sau: Nghĩa</option>
            <option value="vi_front">Mặt trước: Nghĩa → Mặt sau: Kana + Kanji</option>
          </select>

          <button
            type="button"
            onClick={handleExportAnki}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 font-medium"
            style={{
              backgroundColor: "var(--accent)",
              color: "#ffffff",
            }}
          >
            <Download size={15} strokeWidth={1.5} />
            <span>Xuất file Anki</span>
          </button>
        </div>
      </section>

      {/* Audio Speed, Auto-Play & Micro-SFX */}
      <section
        className="space-y-4 rounded-xl p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div>
          <h2 className="text-[16px] font-medium">Âm thanh học tập (TTS & Hiệu ứng)</h2>
          <p className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            Chỉnh tốc độ phát âm tiếng Nhật, độ trễ tự động đọc khi ôn thẻ và âm thanh phản hồi nhẹ.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            Tốc độ giọng đọc tiếng Nhật
          </div>
          <div className="flex gap-2">
            {[0.75, 0.92, 1.1].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => prefs.setTtsRate(rate)}
                className="font-mono-num h-9 cursor-pointer rounded-lg px-3.5 text-[13px]"
                style={{
                  backgroundColor:
                    prefs.ttsRate === rate ? "var(--bg-raised)" : "transparent",
                  color:
                    prefs.ttsRate === rate ? "var(--text-primary)" : "var(--text-muted)",
                  border:
                    prefs.ttsRate === rate
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-hairline)",
                }}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
            Tự động đọc phát âm khi ôn Flashcard
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: null as AutoPlayDelayMs, label: "Tắt" },
                { value: 0 as AutoPlayDelayMs, label: "Ngay lập tức (0s)" },
                { value: 500 as AutoPlayDelayMs, label: "Trễ 0.5s" },
                { value: 1000 as AutoPlayDelayMs, label: "Trễ 1s" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => prefs.setAutoPlayDelayMs(opt.value)}
                className="h-9 cursor-pointer rounded-lg px-3.5 text-[13px]"
                style={{
                  backgroundColor:
                    prefs.autoPlayDelayMs === opt.value ? "var(--bg-raised)" : "transparent",
                  color:
                    prefs.autoPlayDelayMs === opt.value
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                  border:
                    prefs.autoPlayDelayMs === opt.value
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-hairline)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <div className="text-[13px] font-medium">Hiệu ứng âm thanh vi mô (Micro-SFX)</div>
            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              Phát tiếng nhẹ khi lật thẻ, trả lời đúng/sai (Web Audio API, mặc định tắt)
            </div>
          </div>
          <button
            type="button"
            onClick={prefs.toggleSoundFx}
            className="h-9 cursor-pointer rounded-lg px-4 text-[13px] font-medium"
            style={{
              backgroundColor: prefs.soundFxEnabled
                ? "var(--accent-soft)"
                : "var(--bg-raised)",
              color: prefs.soundFxEnabled ? "var(--accent)" : "var(--text-secondary)",
              border: prefs.soundFxEnabled
                ? "1px solid var(--accent)"
                : "1px solid var(--border-hairline)",
            }}
          >
            {prefs.soundFxEnabled ? "Đang bật" : "Đang tắt"}
          </button>
        </div>
      </section>

      {/* Danger Zone */}
      <section
        className="space-y-3 rounded-xl p-6"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <h2 className="text-[16px] font-medium" style={{ color: "var(--negative)" }}>
          Đặt lại toàn bộ tiến độ
        </h2>
        <p className="text-[13px]" style={{ color: "var(--text-secondary)" }}>
          Xóa sạch toàn bộ thẻ SRS, lịch sử ôn tập và điểm bài tập khỏi IndexedDB (không ảnh hưởng đến file Markdown trong repo).
        </p>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-lg px-4 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--negative-soft)",
              color: "var(--negative)",
              border: "1px solid var(--negative)",
            }}
          >
            <Trash2 size={14} strokeWidth={1.5} />
            <span>Xóa tiến độ cục bộ</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAll}
              className="h-9 cursor-pointer rounded-lg px-4 text-[13px] font-medium"
              style={{ backgroundColor: "var(--negative)", color: "#ffffff" }}
            >
              Xác nhận xóa vĩnh viễn
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 cursor-pointer rounded-lg px-4 text-[13px]"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-primary)",
              }}
            >
              Hủy
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
