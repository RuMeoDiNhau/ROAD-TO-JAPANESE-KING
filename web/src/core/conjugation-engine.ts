import type { VocabItem } from "./types";
import { normalizeJapanese } from "./quiz-grader";

export type ConjugationTargetId =
  | "verb_neg"
  | "verb_past"
  | "verb_past_neg"
  | "verb_invite"
  | "verb_lets"
  | "adj_i_neg"
  | "adj_na_neg"
  | "adj_noun_mod";

export interface ConjugationRule {
  id: ConjugationTargetId;
  labelVi: string;
  hintVi: string;
  minLesson: number;
  appliesTo: "verb_masu" | "adj_i" | "adj_na";
}

export interface ConjugationPrompt {
  id: string;
  vocab: VocabItem;
  rule: ConjugationRule;
  baseForm: string;
  expectedAnswers: string[];
  trapNote?: string;
}

export const CONJUGATION_RULES: ConjugationRule[] = [
  {
    id: "verb_neg",
    labelVi: "Phủ định hiện tại (～ません)",
    hintVi: "Đổi ます → ません",
    minLesson: 4,
    appliesTo: "verb_masu",
  },
  {
    id: "verb_past",
    labelVi: "Quá khứ khẳng định (～ました)",
    hintVi: "Đổi ます → ました",
    minLesson: 4,
    appliesTo: "verb_masu",
  },
  {
    id: "verb_past_neg",
    labelVi: "Quá khứ phủ định (～ませんでした)",
    hintVi: "Đổi ます → ませんでした",
    minLesson: 4,
    appliesTo: "verb_masu",
  },
  {
    id: "verb_invite",
    labelVi: "Rủ rê lịch sự (～ませんか)",
    hintVi: "Đổi ます → ませんか",
    minLesson: 6,
    appliesTo: "verb_masu",
  },
  {
    id: "verb_lets",
    labelVi: "Đề nghị cùng làm (～ましょう)",
    hintVi: "Đổi ます → ましょう",
    minLesson: 6,
    appliesTo: "verb_masu",
  },
  {
    id: "adj_i_neg",
    labelVi: "Tính từ い — Phủ định (～くないです)",
    hintVi: "Bỏ い → くないです (bẫy: いい → よくないです)",
    minLesson: 8,
    appliesTo: "adj_i",
  },
  {
    id: "adj_na_neg",
    labelVi: "Tính từ な — Phủ định (～じゃ ありません)",
    hintVi: "Bỏ な → じゃ ありません (bẫy: きれい / ゆうめい)",
    minLesson: 8,
    appliesTo: "adj_na",
  },
];

const TRAP_NA_ADJECTIVES = new Set(["きれい", "ゆうめい", "きらい"]);

export function conjugateItem(
  vocab: VocabItem,
  rule: ConjugationRule
): { baseForm: string; expectedAnswers: string[]; trapNote?: string } {
  const cleanKana = vocab.kana.replace(/［[^］]*］/g, "").trim();

  if (rule.appliesTo === "verb_masu") {
    const stem = cleanKana.replace(/ます$/, "");
    switch (rule.id) {
      case "verb_neg":
        return { baseForm: cleanKana, expectedAnswers: [`${stem}ません`] };
      case "verb_past":
        return { baseForm: cleanKana, expectedAnswers: [`${stem}ました`] };
      case "verb_past_neg":
        return { baseForm: cleanKana, expectedAnswers: [`${stem}ませんでした`] };
      case "verb_invite":
        return { baseForm: cleanKana, expectedAnswers: [`${stem}ませんか`] };
      case "verb_lets":
        return { baseForm: cleanKana, expectedAnswers: [`${stem}ましょう`] };
      default:
        return { baseForm: cleanKana, expectedAnswers: [cleanKana] };
    }
  }

  if (rule.appliesTo === "adj_i") {
    if (cleanKana.startsWith("いい")) {
      return {
        baseForm: "いい",
        expectedAnswers: ["よくないです", "よくありません"],
        trapNote: "Bẫy kinh điển Bài 8: いい đổi về gốc よい → よくないです (không nói いくないです).",
      };
    }
    const stem = cleanKana.replace(/い$/, "");
    return {
      baseForm: cleanKana,
      expectedAnswers: [`${stem}くないです`, `${stem}くありません`],
    };
  }

  // adj_na
  const stem = cleanKana.replace(/な$/, "");
  const trapNote = TRAP_NA_ADJECTIVES.has(stem)
    ? `Bẫy kinh điển: ${stem} kết thúc bằng い nhưng là tính từ đuôi な → ${stem}じゃ ありません.`
    : undefined;
  return {
    baseForm: `${stem}［な］`,
    expectedAnswers: [
      `${stem}じゃありません`,
      `${stem}ではありません`,
      `${stem}じゃないです`,
    ],
    trapNote,
  };
}

export function getUnlockedRules(maxLesson: number): ConjugationRule[] {
  return CONJUGATION_RULES.filter((r) => r.minLesson <= maxLesson);
}

export function buildConjugationDeck(
  vocabList: VocabItem[],
  minLesson: number,
  maxLesson: number,
  count: number = 15
): ConjugationPrompt[] {
  const rules = getUnlockedRules(maxLesson);
  const scopedVocab = vocabList.filter(
    (v) =>
      v.lessonId >= minLesson &&
      v.lessonId <= maxLesson &&
      (v.partOfSpeech === "verb_masu" ||
        v.partOfSpeech === "adj_i" ||
        v.partOfSpeech === "adj_na")
  );

  const candidates: ConjugationPrompt[] = [];
  for (const v of scopedVocab) {
    const matchingRules = rules.filter((r) => r.appliesTo === v.partOfSpeech);
    for (const r of matchingRules) {
      const res = conjugateItem(v, r);
      candidates.push({
        id: `${v.id}__${r.id}`,
        vocab: v,
        rule: r,
        baseForm: res.baseForm,
        expectedAnswers: res.expectedAnswers,
        trapNote: res.trapNote,
      });
    }
  }

  // Shuffle deterministically-enough with Fisher-Yates
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.slice(0, count);
}

export function gradeConjugation(userInput: string, prompt: ConjugationPrompt): boolean {
  const norm = normalizeJapanese(userInput);
  return prompt.expectedAnswers.some((ans) => normalizeJapanese(ans) === norm);
}
