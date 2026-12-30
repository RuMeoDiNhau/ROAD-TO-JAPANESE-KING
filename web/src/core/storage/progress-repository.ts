import type {
  BackupPayloadV1,
  DailyActivityRecord,
  QuizAttemptRecord,
  ReviewLogRecord,
  SrsCardRecord,
  SrsItemType,
} from "../types";

/**
 * ProgressRepository — Clean storage seam.
 * Stage 1 uses IndexedDbProgressAdapter (Dexie).
 * Future cloud sync (e.g. Supabase) implements this exact interface without touching UI or SRS.
 */
export interface ProgressRepository {
  getAllCards(): Promise<SrsCardRecord[]>;
  getDueCards(now?: Date, lessonId?: number): Promise<SrsCardRecord[]>;
  activateCards(
    items: Array<{ cardId: string; itemType: SrsItemType; lessonId: number }>,
    now?: Date
  ): Promise<number>;
  removeCards(cardIds: string[]): Promise<number>;
  saveReview(
    updatedCard: SrsCardRecord,
    log: Omit<ReviewLogRecord, "id">
  ): Promise<void>;
  recordPracticeReview(log: Omit<ReviewLogRecord, "id">): Promise<void>;
  saveQuizAttempt(attempt: Omit<QuizAttemptRecord, "id">): Promise<void>;
  getQuizAttempts(lessonId?: number): Promise<QuizAttemptRecord[]>;
  recordConjugationDrill(count: number, date?: Date): Promise<void>;
  getDailyActivity(days?: number): Promise<DailyActivityRecord[]>;
  exportBackup(): Promise<BackupPayloadV1>;
  importBackup(payload: BackupPayloadV1): Promise<void>;
  resetAll(): Promise<void>;
}
