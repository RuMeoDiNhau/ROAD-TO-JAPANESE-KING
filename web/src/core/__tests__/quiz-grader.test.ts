import { describe, expect, it } from "vitest";
import {
  gradeFillBlank,
  gradeFillBlankDetailed,
  gradeVocabTyping,
  gradeVocabTypingDetailed,
  gradeWordOrder,
  levenshteinDistance,
  normalizeJapanese,
} from "../quiz-grader";

describe("quiz-grader", () => {
  it("normalizes full-width spaces, digits, and punctuation", () => {
    expect(normalizeJapanese("わたしは　６じに　おきます。")).toBe("わたしは6じにおきます");
  });

  it("accepts empty markers for ∅ particle questions", () => {
    expect(gradeFillBlank("", "∅")).toBe(true);
    expect(gradeFillBlank("∅", "∅")).toBe(true);
    expect(gradeFillBlank("-", "∅")).toBe(true);
    expect(gradeFillBlank("に", "∅")).toBe(false);
  });

  it("supports multi-variant particle answers like 'に (hoặc から)'", () => {
    expect(gradeFillBlank("に", "に (hoặc から)")).toBe(true);
    expect(gradeFillBlank("から", "に (hoặc から)")).toBe(true);
    expect(gradeFillBlank("へ", "に (hoặc から)")).toBe(false);
  });

  it("grades vocab typing for both kana and kanji, ignoring optional brackets", () => {
    expect(gradeVocabTyping("きれい", "きれい［な］", "")).toBe(true);
    expect(gradeVocabTyping("たべます", "たべます", "食べます")).toBe(true);
    expect(gradeVocabTyping("食べます", "たべます", "食べます")).toBe(true);
    expect(gradeVocabTyping("のみます", "たべます", "食べます")).toBe(false);
  });

  it("grades word order ignoring spaces and trailing punctuation", () => {
    expect(
      gradeWordOrder(
        ["テーブルの", "うえに", "はなが", "あります"],
        "テーブルの うえに はなが あります。"
      )
    ).toBe(true);
  });

  it("detects near-miss (edit distance 1) on >= 4-char answers but never on short particles", () => {
    expect(levenshteinDistance("たべます", "たべまう")).toBe(1);

    // Long answer off by 1 char -> nearMiss = true, isCorrect = false (user decides)
    const nearLong = gradeFillBlankDetailed("たべまう", "たべます");
    expect(nearLong.isCorrect).toBe(false);
    expect(nearLong.nearMiss).toBe(true);

    // Short 1-2 char particle wrong -> NEVER nearMiss
    const wrongParticle = gradeFillBlankDetailed("が", "は");
    expect(wrongParticle.isCorrect).toBe(false);
    expect(wrongParticle.nearMiss).toBe(false);

    const wrongTwoChar = gradeFillBlankDetailed("かれ", "から");
    expect(wrongTwoChar.isCorrect).toBe(false);
    expect(wrongTwoChar.nearMiss).toBe(false);

    // Vocab typing near-miss
    const nearTyping = gradeVocabTypingDetailed("べんきょうしま", "べんきょうします", "勉強します");
    expect(nearTyping.isCorrect).toBe(false);
    expect(nearTyping.nearMiss).toBe(true);
  });
});
