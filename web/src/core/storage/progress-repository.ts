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

  // Wave 1: Personal Notes, Flags & Tags (Benkyō + CollaNote)
  getAllNotes(): Promise<StudyNoteRecord[]>;
  getNote(cardId: string): Promise<StudyNoteRecord | undefined>;
  upsertNote(record: StudyNoteRecord): Promise<void>;

  // Wave 1: Mistakes Queue (Duolingo)
  getMistakes(): Promise<MistakeRecord[]>;
  resolveMistake(questionId: string): Promise<void>;

  exportBackup(): Promise<BackupPayloadV2>;
  importBackup(payload: BackupPayload): Promise<void>;
  resetAll(): Promise<void>;
}
