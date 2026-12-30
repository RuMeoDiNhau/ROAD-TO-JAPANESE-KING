import { describe, expect, it } from "vitest";
import {
  gradeFillBlank,
  gradeVocabTyping,
  gradeWordOrder,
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
});
