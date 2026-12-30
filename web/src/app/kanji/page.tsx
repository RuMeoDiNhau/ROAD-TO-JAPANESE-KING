import React from "react";
import { KANJI_LIST } from "@/core/content";
import { KanjiGrid } from "@/components/study/KanjiGrid";

export default function KanjiPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] leading-[1.15] font-normal">Kho chữ Hán (I Love KANJI)</h1>
        <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
          Toàn bộ {KANJI_LIST.length} chữ Kanji Bài 1–10 kèm Âm Hán Việt, On/Kun và ví dụ trong Minna no Nihongo
        </p>
      </div>
      <KanjiGrid items={KANJI_LIST} showLessonFilter={true} />
    </div>
  );
}
