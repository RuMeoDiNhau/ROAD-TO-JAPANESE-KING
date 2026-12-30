import Dexie, { type Table } from "dexie";
import { createInitialSrsCard, isCardDue, sortDueQueue } from "../srs-engine";
import type {
  BackupPayload,
  BackupPayloadV2,
  DailyActivityRecord,
  MistakeRecord,
  QuizAttemptRecord,
  ReviewLogRecord,
  SrsCardRecord,
  SrsItemType,
  StudyNoteRecord,
} from "../types";
import type { ProgressRepository } from "./progress-repository";

class MinnaMasterDexie extends Dexie {
  srsCards!: Table<SrsCardRecord, string>;
  reviewLogs!: Table<ReviewLogRecord, number>;
  quizAttempts!: Table<QuizAttemptRecord, number>;
  dailyActivity!: Table<DailyActivityRecord, string>;
  studyNotes!: Table<StudyNoteRecord, string>;
  mistakeQueue!: Table<MistakeRecord, string>;

  constructor(dbName: string = "MinnaMasterDB") {
    super(dbName);
    this.version(1).stores({
      srsCards: "cardId, itemType, lessonId, due, state, mistakeCount",
      reviewLogs: "++id, cardId, reviewedAt, mode",
      quizAttempts: "++id, lessonId, sectionId, completedAt",
      dailyActivity: "dateKey",
    });
    this.version(2)
      .stores({
        srsCards: "cardId, itemType, lessonId, due, state, mistakeCount",
        reviewLogs: "++id, cardId, reviewedAt, mode",
        quizAttempts: "++id, lessonId, sectionId, completedAt",
        dailyActivity: "dateKey",
        studyNotes: "cardId, flagged, *tags, updatedAt",
        mistakeQueue: "questionId, lessonId, sectionId, lastWrongAt",
      })
      .upgrade(async (tx) => {
        // Seed mistakeQueue from existing v1 quizAttempts
        const attempts = await tx.table("quizAttempts").toArray();
        const seeded = buildMistakesFromAttempts(attempts as QuizAttemptRecord[]);
        if (seeded.length > 0) {
          await tx.table("mistakeQueue").bulkPut(seeded);
        }
      });
  }
}

function buildMistakesFromAttempts(attempts: QuizAttemptRecord[]): MistakeRecord[] {
  const map = new Map<string, MistakeRecord>();
  const sorted = [...attempts].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );
  for (const attempt of sorted) {
    for (const qId of attempt.wrongQuestionIds) {
      const existing = map.get(qId);
      map.set(qId, {
        questionId: qId,
        lessonId: attempt.lessonId,
        sectionId: attempt.sectionId,
        wrongCount: (existing?.wrongCount ?? 0) + 1,
        lastWrongAt: attempt.completedAt,
      });
    }
  }
  return Array.from(map.values());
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
      this.db.mistakeQueue,
      async () => {
        await this.db.quizAttempts.add(attempt);
        const existing = await this.db.dailyActivity.get(dateKey);
        await this.db.dailyActivity.put({
          dateKey,
          reviewsCount: existing?.reviewsCount ?? 0,
          quizzesCount: (existing?.quizzesCount ?? 0) + 1,
          conjugationCount: existing?.conjugationCount ?? 0,
        });
        for (const qId of attempt.wrongQuestionIds) {
          const prev = await this.db.mistakeQueue.get(qId);
          await this.db.mistakeQueue.put({
            questionId: qId,
            lessonId: attempt.lessonId,
            sectionId: attempt.sectionId,
            wrongCount: (prev?.wrongCount ?? 0) + 1,
            lastWrongAt: attempt.completedAt,
          });
        }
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

  async getAllNotes(): Promise<StudyNoteRecord[]> {
    return this.db.studyNotes.toArray();
  }

  async getNote(cardId: string): Promise<StudyNoteRecord | undefined> {
    return this.db.studyNotes.get(cardId);
  }

  async upsertNote(record: StudyNoteRecord): Promise<void> {
    const cleanedTags = Array.from(
      new Set(record.tags.map((t) => t.trim()).filter(Boolean))
    );
    const cleanedNote = record.note.trim();
    if (!cleanedNote && !record.flagged && cleanedTags.length === 0) {
      await this.db.studyNotes.delete(record.cardId);
      return;
    }
    await this.db.studyNotes.put({
      ...record,
      note: cleanedNote,
      tags: cleanedTags,
      updatedAt: record.updatedAt || new Date().toISOString(),
    });
  }

  async getMistakes(): Promise<MistakeRecord[]> {
    const list = await this.db.mistakeQueue.toArray();
    return list.sort(
      (a, b) => new Date(b.lastWrongAt).getTime() - new Date(a.lastWrongAt).getTime()
    );
  }

  async resolveMistake(questionId: string): Promise<void> {
    await this.db.mistakeQueue.delete(questionId);
  }

  async exportBackup(): Promise<BackupPayloadV2> {
    const [srsCards, reviewLogs, quizAttempts, dailyActivity, studyNotes, mistakeQueue] =
      await Promise.all([
        this.db.srsCards.toArray(),
        this.db.reviewLogs.toArray(),
        this.db.quizAttempts.toArray(),
        this.db.dailyActivity.toArray(),
        this.db.studyNotes.toArray(),
        this.db.mistakeQueue.toArray(),
      ]);
    return {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      srsCards,
      reviewLogs,
      quizAttempts,
      dailyActivity,
      studyNotes,
      mistakeQueue,
    };
  }

  async importBackup(payload: BackupPayload): Promise<void> {
    if (
      !payload ||
      (payload.schemaVersion !== 1 && payload.schemaVersion !== 2) ||
      !Array.isArray(payload.srsCards) ||
      !Array.isArray(payload.reviewLogs) ||
      !Array.isArray(payload.quizAttempts) ||
      !Array.isArray(payload.dailyActivity)
    ) {
      throw new Error("File sao lưu không đúng định dạng BackupPayload (v1/v2).");
    }

    const studyNotes =
      payload.schemaVersion === 2 && Array.isArray(payload.studyNotes)
        ? payload.studyNotes
        : [];
    const mistakeQueue =
      payload.schemaVersion === 2 && Array.isArray(payload.mistakeQueue)
        ? payload.mistakeQueue
        : buildMistakesFromAttempts(payload.quizAttempts);

    await this.db.transaction(
      "rw",
      [
        this.db.srsCards,
        this.db.reviewLogs,
        this.db.quizAttempts,
        this.db.dailyActivity,
        this.db.studyNotes,
        this.db.mistakeQueue,
      ],
      async () => {
        await this.db.srsCards.clear();
        await this.db.reviewLogs.clear();
        await this.db.quizAttempts.clear();
        await this.db.dailyActivity.clear();
        await this.db.studyNotes.clear();
        await this.db.mistakeQueue.clear();

        if (payload.srsCards.length > 0) await this.db.srsCards.bulkAdd(payload.srsCards);
        if (payload.reviewLogs.length > 0) await this.db.reviewLogs.bulkAdd(payload.reviewLogs);
        if (payload.quizAttempts.length > 0) await this.db.quizAttempts.bulkAdd(payload.quizAttempts);
        if (payload.dailyActivity.length > 0) await this.db.dailyActivity.bulkAdd(payload.dailyActivity);
        if (studyNotes.length > 0) await this.db.studyNotes.bulkAdd(studyNotes);
        if (mistakeQueue.length > 0) await this.db.mistakeQueue.bulkAdd(mistakeQueue);
      }
    );
  }

  async resetAll(): Promise<void> {
    await this.db.transaction(
      "rw",
      [
        this.db.srsCards,
        this.db.reviewLogs,
        this.db.quizAttempts,
        this.db.dailyActivity,
        this.db.studyNotes,
        this.db.mistakeQueue,
      ],
      async () => {
        await this.db.srsCards.clear();
        await this.db.reviewLogs.clear();
        await this.db.quizAttempts.clear();
        await this.db.dailyActivity.clear();
        await this.db.studyNotes.clear();
        await this.db.mistakeQueue.clear();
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
