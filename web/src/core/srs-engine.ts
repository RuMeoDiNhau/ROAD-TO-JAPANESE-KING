import {
  createEmptyCard,
  fsrs,
  Rating,
  State,
  type Card,
  type Grade,
} from "ts-fsrs";
import type {
  MemoryLevel,
  ReviewRating,
  SrsCardRecord,
  SrsItemType,
  SrsStateName,
} from "./types";

const scheduler = fsrs({
  request_retention: 0.9,
  enable_fuzz: true,
});

const STATE_TO_NAME: Record<State, SrsStateName> = {
  [State.New]: "New",
  [State.Learning]: "Learning",
  [State.Review]: "Review",
  [State.Relearning]: "Relearning",
};

const NAME_TO_STATE: Record<SrsStateName, State> = {
  New: State.New,
  Learning: State.Learning,
  Review: State.Review,
  Relearning: State.Relearning,
};

const RATING_TO_GRADE: Record<ReviewRating, Grade> = {
  1: Rating.Again,
  2: Rating.Hard,
  3: Rating.Good,
  4: Rating.Easy,
};

export function createInitialSrsCard(
  cardId: string,
  itemType: SrsItemType,
  lessonId: number,
  now: Date = new Date()
): SrsCardRecord {
  const empty = createEmptyCard(now);
  return {
    cardId,
    itemType,
    lessonId,
    state: "New",
    due: empty.due.toISOString(),
    stability: empty.stability,
    difficulty: empty.difficulty,
    elapsedDays: empty.elapsed_days,
    scheduledDays: empty.scheduled_days,
    reps: empty.reps,
    lapses: empty.lapses,
    mistakeCount: 0,
    lastReviewAt: null,
  };
}

function toFsrsCard(rec: SrsCardRecord): Card {
  return {
    due: new Date(rec.due),
    stability: rec.stability,
    difficulty: rec.difficulty,
    elapsed_days: rec.elapsedDays,
    scheduled_days: rec.scheduledDays,
    learning_steps: 0,
    reps: rec.reps,
    lapses: rec.lapses,
    state: NAME_TO_STATE[rec.state],
    last_review: rec.lastReviewAt ? new Date(rec.lastReviewAt) : undefined,
  };
}

export function scheduleNextReview(
  record: SrsCardRecord,
  rating: ReviewRating,
  now: Date = new Date()
): SrsCardRecord {
  const fsrsCard = toFsrsCard(record);
  const grade = RATING_TO_GRADE[rating];
  const result = scheduler.next(fsrsCard, now, grade);
  const next = result.card;

  return {
    ...record,
    state: STATE_TO_NAME[next.state],
    due: next.due.toISOString(),
    stability: next.stability,
    difficulty: next.difficulty,
    elapsedDays: next.elapsed_days,
    scheduledDays: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    mistakeCount: rating === 1 ? record.mistakeCount + 1 : record.mistakeCount,
    lastReviewAt: now.toISOString(),
  };
}

export function previewIntervals(
  record: SrsCardRecord,
  now: Date = new Date()
): Record<ReviewRating, string> {
  const fsrsCard = toFsrsCard(record);
  const out = {} as Record<ReviewRating, string>;
  ([1, 2, 3, 4] as ReviewRating[]).forEach((r) => {
    const next = scheduler.next(fsrsCard, now, RATING_TO_GRADE[r]).card;
    const diffMs = Math.max(0, next.due.getTime() - now.getTime());
    const diffMin = Math.round(diffMs / 60000);
    if (diffMin < 60) {
      out[r] = `${Math.max(1, diffMin)}p`;
    } else if (diffMin < 60 * 24) {
      out[r] = `${Math.round(diffMin / 60)}g`;
    } else {
      out[r] = `${Math.round(diffMin / (60 * 24))}n`;
    }
  });
  return out;
}

export function isCardDue(record: SrsCardRecord, now: Date = new Date()): boolean {
  return new Date(record.due).getTime() <= now.getTime();
}

export function sortDueQueue(cards: SrsCardRecord[]): SrsCardRecord[] {
  return [...cards].sort((a, b) => {
    // Ghost/high-mistake cards surface first, then oldest due date
    if (a.mistakeCount !== b.mistakeCount && (a.mistakeCount > 0 || b.mistakeCount > 0)) {
      return b.mistakeCount - a.mistakeCount;
    }
    return new Date(a.due).getTime() - new Date(b.due).getTime();
  });
}

export function calculateStreak(dateKeys: string[], today: Date = new Date()): number {
  const activeSet = new Set(dateKeys);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const cursor = new Date(today);
  // Allow streak to continue if studied today or yesterday
  if (!activeSet.has(fmt(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeSet.has(fmt(cursor))) return 0;
  }
  let streak = 0;
  while (activeSet.has(fmt(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * 5-level memory model inspired by MochiKanji, derived directly from FSRS stability & state.
 */
export function getMemoryLevel(card: SrsCardRecord): MemoryLevel {
  if (card.state === "New" || card.state === "Relearning" || card.stability < 1) {
    return 1;
  }
  if (card.stability < 3) return 2;
  if (card.stability < 10) return 3;
  if (card.stability < 30) return 4;
  return 5;
}

export function getMemoryDistribution(
  cards: SrsCardRecord[]
): Record<MemoryLevel, number> {
  const dist: Record<MemoryLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const card of cards) {
    dist[getMemoryLevel(card)] += 1;
  }
  return dist;
}

export interface GoldenTimeSummary {
  dueNow: number;
  dueWithin1h: number;
  dueToday: number;
  nextDueAt: string | null;
}

export function getGoldenTimeSummary(
  cards: SrsCardRecord[],
  now: Date = new Date()
): GoldenTimeSummary {
  const nowMs = now.getTime();
  const in1hMs = nowMs + 60 * 60 * 1000;
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const endOfTodayMs = endOfToday.getTime();

  let dueNow = 0;
  let dueWithin1h = 0;
  let dueToday = 0;
  let nextFutureMs: number | null = null;

  for (const card of cards) {
    const dueMs = new Date(card.due).getTime();
    if (dueMs <= nowMs) {
      dueNow += 1;
      dueWithin1h += 1;
      dueToday += 1;
    } else {
      if (dueMs <= in1hMs) dueWithin1h += 1;
      if (dueMs <= endOfTodayMs) dueToday += 1;
      if (nextFutureMs === null || dueMs < nextFutureMs) {
        nextFutureMs = dueMs;
      }
    }
  }

  return {
    dueNow,
    dueWithin1h,
    dueToday,
    nextDueAt: nextFutureMs !== null ? new Date(nextFutureMs).toISOString() : null,
  };
}
