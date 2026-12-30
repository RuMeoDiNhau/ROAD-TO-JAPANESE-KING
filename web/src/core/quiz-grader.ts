/**
 * QuizGrader — Forgiving Japanese answer normalizer & matcher.
 * Handles NFKC width normalization, whitespace stripping, empty particle marker (∅),
 * parenthetical optional text, and multi-variant answers ("に (hoặc から)").
 */

export function normalizeJapanese(input: string): string {
  return input
    .normalize("NFKC")
    .replace(/[\s\u3000]+/g, "")
    .replace(/[。、.,!?！？「」『』]/g, "")
    .trim()
    .toLowerCase();
}

const EMPTY_MARKERS = new Set(["", "∅", "ø", "x", "-", "0", "none", "khong", "không"]);

export function expandAcceptedAnswers(rawAnswer: string): string[] {
  const variants = new Set<string>();
  const cleaned = rawAnswer.trim();

  // Split by "(hoặc ...)" or "/" or "、"
  const parts = cleaned
    .replace(/\(hoặc\s+([^)]+)\)/gi, "/$1")
    .replace(/（hoặc\s+([^）]+)）/gi, "/$1")
    .split(/[\/／]/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    variants.add(normalizeJapanese(part));
    // Also accept version without optional bracketed parts ［...］ or （...）
    const withoutOptional = part
      .replace(/［[^］]*］/g, "")
      .replace(/\[[^\]]*\]/g, "")
      .replace(/（[^）]*）/g, "")
      .replace(/\([^)]*\)/g, "");
    if (withoutOptional.trim()) {
      variants.add(normalizeJapanese(withoutOptional));
    }
    // Also accept version keeping bracketed text without brackets
    const unwrapped = part.replace(/[［］\[\]（）()]/g, "");
    if (unwrapped.trim()) {
      variants.add(normalizeJapanese(unwrapped));
    }
  }

  return Array.from(variants);
}

export function gradeFillBlank(userInput: string, expectedRaw: string): boolean {
  const normUser = normalizeJapanese(userInput);
  const expectedVariants = expandAcceptedAnswers(expectedRaw);

  if (expectedVariants.some((v) => v === "∅" || v === "ø")) {
    return EMPTY_MARKERS.has(normUser);
  }

  return expectedVariants.includes(normUser);
}

export function gradeVocabTyping(
  userInput: string,
  kana: string,
  kanji: string
): boolean {
  const normUser = normalizeJapanese(userInput);
  if (!normUser) return false;

  const accepted = new Set<string>();
  for (const v of expandAcceptedAnswers(kana)) {
    if (v) accepted.add(v);
  }
  if (kanji) {
    for (const v of expandAcceptedAnswers(kanji)) {
      if (v) accepted.add(v);
    }
  }
  // Remove leading/trailing wave dashes ~ or —
  for (const base of Array.from(accepted)) {
    accepted.add(base.replace(/^[～~—-]+|[～~—-]+$/g, ""));
  }
  return accepted.has(normUser);
}

export function gradeWordOrder(selectedTokens: string[], expectedSentence: string): boolean {
  const joined = normalizeJapanese(selectedTokens.join(""));
  const expectedVariants = expandAcceptedAnswers(expectedSentence);
  return expectedVariants.includes(joined);
}
