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

/**
 * Levenshtein edit distance (inspired by Duolingo's LibEditDistance).
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const chA = a[i - 1];
    for (let j = 1; j <= n; j++) {
      const cost = chA === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

export interface GradeDetail {
  isCorrect: boolean;
  nearMiss: boolean;
  distance: number;
}

/**
 * Detailed fill-blank grading.
 * Near-miss (distance === 1) only triggers when both user input and expected answer
 * are >= 4 normalized characters, so 1–3 char particles/short words are never treated as typos.
 * Never auto-passes near-miss: user decides whether to override.
 */
export function gradeFillBlankDetailed(
  userInput: string,
  expectedRaw: string
): GradeDetail {
  const normUser = normalizeJapanese(userInput);
  const expectedVariants = expandAcceptedAnswers(expectedRaw);

  if (expectedVariants.some((v) => v === "∅" || v === "ø")) {
    const ok = EMPTY_MARKERS.has(normUser);
    return { isCorrect: ok, nearMiss: false, distance: ok ? 0 : normUser.length };
  }

  if (expectedVariants.includes(normUser)) {
    return { isCorrect: true, nearMiss: false, distance: 0 };
  }

  let minDistance = Infinity;
  let nearMiss = false;
  for (const variant of expectedVariants) {
    if (!variant) continue;
    const d = levenshteinDistance(normUser, variant);
    if (d < minDistance) minDistance = d;
    if (d === 1 && normUser.length >= 4 && variant.length >= 4) {
      nearMiss = true;
    }
  }

  return {
    isCorrect: false,
    nearMiss,
    distance: Number.isFinite(minDistance) ? minDistance : normUser.length,
  };
}

export function gradeVocabTypingDetailed(
  userInput: string,
  kana: string,
  kanji: string
): GradeDetail {
  const normUser = normalizeJapanese(userInput);
  if (!normUser) return { isCorrect: false, nearMiss: false, distance: 0 };

  const accepted = new Set<string>();
  for (const v of expandAcceptedAnswers(kana)) {
    if (v) accepted.add(v);
  }
  if (kanji) {
    for (const v of expandAcceptedAnswers(kanji)) {
      if (v) accepted.add(v);
    }
  }
  for (const base of Array.from(accepted)) {
    accepted.add(base.replace(/^[～~—-]+|[～~—-]+$/g, ""));
  }

  if (accepted.has(normUser)) {
    return { isCorrect: true, nearMiss: false, distance: 0 };
  }

  let minDistance = Infinity;
  let nearMiss = false;
  for (const variant of accepted) {
    if (!variant) continue;
    const d = levenshteinDistance(normUser, variant);
    if (d < minDistance) minDistance = d;
    if (d === 1 && normUser.length >= 4 && variant.length >= 4) {
      nearMiss = true;
    }
  }

  return {
    isCorrect: false,
    nearMiss,
    distance: Number.isFinite(minDistance) ? minDistance : normUser.length,
  };
}
