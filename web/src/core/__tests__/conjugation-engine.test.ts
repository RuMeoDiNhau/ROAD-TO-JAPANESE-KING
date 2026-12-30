import { describe, expect, it } from "vitest";
import {
  buildConjugationDeck,
  CONJUGATION_RULES,
  conjugateItem,
  getUnlockedRules,
  gradeConjugation,
} from "../conjugation-engine";
import type { VocabItem } from "../types";

const sampleVocab: VocabItem[] = [
  { id: "v1", lessonId: 4, stt: 1, kana: "おきます", kanji: "起きます", meaning: "dậy", partOfSpeech: "verb_masu" },
  { id: "v2", lessonId: 6, stt: 1, kana: "たべます", kanji: "食べます", meaning: "ăn", partOfSpeech: "verb_masu" },
  { id: "v3", lessonId: 8, stt: 15, kana: "いい（よい）", kanji: "", meaning: "tốt", partOfSpeech: "adj_i" },
  { id: "v4", lessonId: 8, stt: 2, kana: "きれい［な］", kanji: "", meaning: "đẹp", partOfSpeech: "adj_na" },
  { id: "v5", lessonId: 8, stt: 5, kana: "ゆうめい［な］", kanji: "有名［な］", meaning: "nổi tiếng", partOfSpeech: "adj_na" },
];

describe("conjugation-engine", () => {
  it("locks rules strictly to maxLesson scope", () => {
    expect(getUnlockedRules(5).map((r) => r.id)).toEqual([
      "verb_neg",
      "verb_past",
      "verb_past_neg",
    ]);
    expect(getUnlockedRules(6).map((r) => r.id)).toContain("verb_invite");
    expect(getUnlockedRules(6).map((r) => r.id)).not.toContain("adj_i_neg");
    expect(getUnlockedRules(8).map((r) => r.id)).toContain("adj_i_neg");
    expect(getUnlockedRules(8).map((r) => r.id)).toContain("adj_na_neg");
  });

  it("handles classic traps: いい -> よくないです, きれい/ゆうめい -> じゃありません", () => {
    const adjIRule = CONJUGATION_RULES.find((r) => r.id === "adj_i_neg")!;
    const adjNaRule = CONJUGATION_RULES.find((r) => r.id === "adj_na_neg")!;

    const resIi = conjugateItem(sampleVocab[2], adjIRule);
    expect(resIi.expectedAnswers).toContain("よくないです");
    expect(resIi.trapNote).toBeTruthy();

    const resKirei = conjugateItem(sampleVocab[3], adjNaRule);
    expect(resKirei.expectedAnswers).toContain("きれいじゃありません");
    expect(resKirei.trapNote).toBeTruthy();

    const resYumei = conjugateItem(sampleVocab[4], adjNaRule);
    expect(resYumei.expectedAnswers).toContain("ゆうめいじゃありません");
  });

  it("grades user conjugation forgiving spaces", () => {
    const deck = buildConjugationDeck(sampleVocab, 8, 8, 10);
    const kireiPrompt = deck.find((p) => p.vocab.id === "v4")!;
    expect(gradeConjugation("きれいじゃ ありません", kireiPrompt)).toBe(true);
    expect(gradeConjugation("きれいくないです", kireiPrompt)).toBe(false);
  });
});
