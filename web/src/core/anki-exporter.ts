import type { VocabItem } from "./types";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanField(str: string): string {
  return str.replace(/[\t\r\n]+/g, " ").trim();
}

export type AnkiCardMode = "kanji_front" | "jp_front" | "vi_front";

export function buildAnkiExportText(
  items: VocabItem[],
  mode: AnkiCardMode = "kanji_front",
  deckTitle: string = "Minna no Nihongo::Minna Master"
): string {
  const lines = [
    "#separator:tab",
    "#html:true",
    `#deck:${deckTitle}`,
    "#tags column:3",
  ];

  for (const item of items) {
    const kana = escapeHtml(item.kana);
    const kanji = escapeHtml(item.kanji);
    const meaning = escapeHtml(item.meaning);
    const primary = kanji || kana;

    let frontInner = "";
    let backInner = "";

    if (mode === "kanji_front") {
      frontInner = `<div style="font-size:38px;font-weight:600;line-height:1.3;">${primary}</div>`;
      const kanjiLine = kanji
        ? `<div style="font-size:15px;opacity:0.75;margin-top:4px;">Kanji: <b>${kanji}</b></div>`
        : `<div style="font-size:13px;opacity:0.55;margin-top:4px;">(Không có Kanji)</div>`;
      backInner = `<div style="font-size:28px;font-weight:600;color:#0F766E;">${kana}</div>${kanjiLine}<hr style="border:none;border-top:1px solid rgba(120,113,108,0.25);margin:14px auto;width:60%;"><div style="font-size:20px;font-weight:500;">${meaning}</div>`;
    } else if (mode === "jp_front") {
      const kanjiLine = kanji
        ? `<div style="font-size:20px;opacity:0.8;margin-top:6px;">${kanji}</div>`
        : "";
      frontInner = `<div style="font-size:34px;font-weight:600;">${kana}</div>${kanjiLine}`;
      backInner = `<div style="font-size:24px;font-weight:600;color:#0F766E;">${kana}</div>${kanjiLine}<hr style="border:none;border-top:1px solid rgba(120,113,108,0.25);margin:14px auto;width:60%;"><div style="font-size:21px;font-weight:500;">${meaning}</div>`;
    } else {
      frontInner = `<div style="font-size:26px;font-weight:600;line-height:1.4;">${meaning}</div>`;
      const kanjiLine = kanji
        ? `<div style="font-size:19px;opacity:0.8;margin-top:6px;">Kanji: <b>${kanji}</b></div>`
        : "";
      backInner = `<div style="font-size:30px;font-weight:600;color:#0F766E;">${kana}</div>${kanjiLine}<hr style="border:none;border-top:1px solid rgba(120,113,108,0.25);margin:14px auto;width:60%;"><div style="font-size:17px;opacity:0.75;">${meaning}</div>`;
    }

    const badge = `<div style="display:inline-block;font-size:12px;font-weight:500;padding:2px 10px;border-radius:6px;background:rgba(15,118,110,0.12);color:#0F766E;margin-bottom:12px;">Minna no Nihongo · Bài ${item.lessonId}</div>`;
    const front = `<div style="font-family:'Plus Jakarta Sans','Noto Sans JP',sans-serif;text-align:center;padding:16px;">${badge}${frontInner}</div>`;
    const back = `<div style="font-family:'Plus Jakarta Sans','Noto Sans JP',sans-serif;text-align:center;padding:12px;">${backInner}</div>`;
    const tags = `Minna_No_Nihongo Bai_${item.lessonId}`;

    lines.push(`${cleanField(front)}\t${cleanField(back)}\t${tags}`);
  }

  return lines.join("\n") + "\n";
}
