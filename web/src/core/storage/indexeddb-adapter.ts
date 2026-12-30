import Dexie, { type Table } from "dexie";
import { createInitialSrsCard, isCardDue, sortDueQueue } from "../srs-engine";
import type {
  BackupPayloadV1,
  DailyActivityRecord,
  QuizAttemptRecord,
  ReviewLogRecord,
  SrsCardRecord,
  SrsItemType,
} from "../types";
import type { ProgressRepository } from "./progress-repository";

class MinnaMasterDexie extends Dexie {
  srsCards!: Table<SrsCardRecord, string>;
  reviewLogs!: Table<ReviewLogRecord, number>;
  quizAttempts!: Table<QuizAttemptRecord, number>;
  dailyActivity!: Table<DailyActivityRecord, string>;

  constructor(dbName: string = "MinnaMasterDB") {
    super(dbName);
    this.version(1).stores({
      srsCards: "cardId, itemType, lessonId, due, state, mistakeCount",
      reviewLogs: "++id, cardId, reviewedAt, mode",
      quizAttempts: "++id, lessonId, sectionId, completedAt",
      dailyActivity: "dateKey",
    });
  }
}

function toDateKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export class IndexedDbProgressAdapter implements ProgressRepository {
  private db: MinnaMasterDexie;

  constructor(dbName: string = "MinnaMasterDB") {
    this.db = new MinnaMasterDexie(dbName);
  }

  async getAllCards(): Promise<SrsCardRecord[]> {
    return this.db.srsCards.toArray();
  }

  async getDueCards(now: Date = new Date(), lessonId?: number): Promise<SrsCardRecord[]> {
    const all = lessonId
      ? await this.db.srsCards.where("lessonId").equals(lessonId).toArray()
      : await this.db.srsCards.toArray();
    const due = all.filter((c) => isCardDue(c, now));
    return sortDueQueue(due);
  }

  async activateCards(
    items: Array<{ cardId: string; itemType: SrsItemType; lessonId: number }>,
    now: Date = new Date()
  ): Promise<number> {
    let added = 0;
    await this.db.transaction("rw", this.db.srsCards, async () => {
      const existingIds = new Set(
        (await this.db.srsCards.bulkGet(items.map((i) => i.cardId)))
          .filter(Boolean)
          .map((c) => (c as SrsCardRecord).cardId)
      );
      const toInsert: SrsCardRecord[] = [];
      for (const item of items) {
        if (!existingIds.has(item.cardId)) {
          toInsert.push(
            createInitialSrsCard(item.cardId, item.itemType, item.lessonId, now)
          );
          existingIds.add(item.cardId);
        }
      }
      if (toInsert.length > 0) {
        await this.db.srsCards.bulkAdd(toInsert);
        added = toInsert.length;
      }
    });
    return added;
  }

  async removeCards(cardIds: string[]): Promise<number> {
    if (cardIds.length === 0) return 0;
    let removed = 0;
    await this.db.transaction("rw", this.db.srsCards, async () => {
      const existing = (await this.db.srsCards.bulkGet(cardIds)).filter(Boolean);
      removed = existing.length;
      if (removed > 0) {
        await this.db.srsCards.bulkDelete(cardIds);
      }
    });
    return removed;
  }

  async saveReview(
    updatedCard: SrsCardRecord,
    log: Omit<ReviewLogRecord, "id">
  ): Promise<void> {
    const dateKey = toDateKey(new Date(log.reviewedAt));
    await this.db.transaction(
      "rw",
      this.db.srsCards,
      this.db.reviewLogs,
      this.db.dailyActivity,
      async () => {
        await this.db.srsCards.put(updatedCard);
        await this.db.reviewLogs.add(log);
        const existing = await this.db.dailyActivity.get(dateKey);
        await this.db.dailyActivity.put({
          dateKey,
          reviewsCount: (existing?.reviewsCount ?? 0) + 1,
          quizzesCount: existing?.quizzesCount ?? 0,
          conjugationCount: existing?.conjugationCount ?? 0,
        });
      }
    );
  }

  async recordPracticeReview(log: Omit<ReviewLogRecord, "id">): Promise<void> {
    const dateKey = toDateKey(new Date(log.reviewedAt));
    await this.db.transaction(
      "rw",
      this.db.reviewLogs,
      this.db.dailyActivity,
      async () => {
        await this.db.reviewLogs.add({ ...log, mode: "practice" });
        const existing = await this.db.dailyActivity.get(dateKey);
        await this.db.dailyActivity.put({
          dateKey,
          reviewsCount: (existing?.reviewsCount ?? 0) + 1,
          quizzesCount: existing?.quizzesCount ?? 0,
          conjugationCount: existing?.conjugationCount ?? 0,
        });
      }
    );
  }

  async saveQuizAttempt(attempt: Omit<QuizAttemptRecord, "id">): Promise<void> {
    const dateKey = toDateKey(new Date(attempt.completedAt));
    await this.db.transaction(
      "rw",
      this.db.quizAttempts,
      this.db.dailyActivity,
      async () => {
        await this.db.quizAttempts.add(attempt);
        const existing = await this.db.dailyActivity.get(dateKey);
        await this.db.dailyActivity.put({
          dateKey,
          reviewsCount: existing?.reviewsCount ?? 0,
          quizzesCount: (existing?.quizzesCount ?? 0) + 1,
          conjugationCount: existing?.conjugationCount ?? 0,
        });
      }
    );
  }

  async getQuizAttempts(lessonId?: number): Promise<QuizAttemptRecord[]> {
    if (lessonId !== undefined) {
      return this.db.quizAttempts.where("lessonId").equals(lessonId).toArray();
    }
    return this.db.quizAttempts.toArray();
  }

  async recordConjugationDrill(count: number, date: Date = new Date()): Promise<void> {
    const dateKey = toDateKey(date);
    await this.db.transaction("rw", this.db.dailyActivity, async () => {
      const existing = await this.db.dailyActivity.get(dateKey);
      await this.db.dailyActivity.put({
        dateKey,
        reviewsCount: existing?.reviewsCount ?? 0,
        quizzesCount: existing?.quizzesCount ?? 0,
        conjugationCount: (existing?.conjugationCount ?? 0) + count,
      });
    });
  }

  async getDailyActivity(days: number = 90): Promise<DailyActivityRecord[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffKey = toDateKey(cutoff);
    return this.db.dailyActivity
      .where("dateKey")
      .aboveOrEqual(cutoffKey)
      .toArray();
  }

  async exportBackup(): Promise<BackupPayloadV1> {
    const [srsCards, reviewLogs, quizAttempts, dailyActivity] = await Promise.all([
      this.db.srsCards.toArray(),
      this.db.reviewLogs.toArray(),
      this.db.quizAttempts.toArray(),
      this.db.dailyActivity.toArray(),
    ]);
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      srsCards,
      reviewLogs,
      quizAttempts,
      dailyActivity,
    };
  }

  async importBackup(payload: BackupPayloadV1): Promise<void> {
    if (
      !payload ||
      payload.schemaVersion !== 1 ||
      !Array.isArray(payload.srsCards) ||
      !Array.isArray(payload.reviewLogs) ||
      !Array.isArray(payload.quizAttempts) ||
      !Array.isArray(payload.dailyActivity)
    ) {
      throw new Error("File sao lưu không đúng định dạng BackupPayloadV1.");
    }

    await this.db.transaction(
      "rw",
      this.db.srsCards,
      this.db.reviewLogs,
      this.db.quizAttempts,
      this.db.dailyActivity,
      async () => {
        await this.db.srsCards.clear();
        await this.db.reviewLogs.clear();
        await this.db.quizAttempts.clear();
        await this.db.dailyActivity.clear();

        if (payload.srsCards.length > 0) await this.db.srsCards.bulkAdd(payload.srsCards);
        if (payload.reviewLogs.length > 0) await this.db.reviewLogs.bulkAdd(payload.reviewLogs);
        if (payload.quizAttempts.length > 0) await this.db.quizAttempts.bulkAdd(payload.quizAttempts);
        if (payload.dailyActivity.length > 0) await this.db.dailyActivity.bulkAdd(payload.dailyActivity);
      }
    );
  }

  async resetAll(): Promise<void> {
    await this.db.transaction(
      "rw",
      this.db.srsCards,
      this.db.reviewLogs,
      this.db.quizAttempts,
      this.db.dailyActivity,
      async () => {
        await this.db.srsCards.clear();
        await this.db.reviewLogs.clear();
        await this.db.quizAttempts.clear();
        await this.db.dailyActivity.clear();
      }
    );
  }
}

let singletonRepo: ProgressRepository | null = null;

export function getProgressRepository(): ProgressRepository {
  if (!singletonRepo) {
    singletonRepo = new IndexedDbProgressAdapter("MinnaMasterDB");
  }
  return singletonRepo;
}
