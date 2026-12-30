export type PartOfSpeech =
  | "verb_masu"
  | "adj_i"
  | "adj_na"
  | "noun"
  | "adverb"
  | "phrase";

export interface VocabItem {
  id: string;
  lessonId: number;
  stt: number;
  kana: string;
  kanji: string;
  meaning: string;
  partOfSpeech: PartOfSpeech;
}

export interface KanjiItem {
  id: string;
  stt: number;
  kanjiLesson: number;
  character: string;
  hanViet: string;
  meaning: string;
  onyomi: string;
  kunyomi: string;
  examples: string[];
  minnaLessons: number[];
}

export interface LessonItem {
  id: number;
  titleJp: string;
  titleVi: string;
  topic: string;
  grammarMarkdown: string;
  vocabCount: number;
  hasExercises: boolean;
}

export type ExerciseKind =
  | "fill_blank"
  | "multiple_choice"
  | "word_order"
  | "self_check";

export interface ExerciseOption {
  key: string;
  text: string;
}

export interface ExerciseQuestion {
  id: string;
  num: number;
  kind: ExerciseKind;
  prompt: string;
  options?: ExerciseOption[];
  tokens?: string[];
  blankCount?: number;
  answers?: string[];
  answer: string;
  explanation: string;
  isMarkdownBlock?: boolean;
}

export interface ExerciseSection {
  id: string;
  lessonId: number;
  sectionNum: number;
  title: string;
  instruction: string;
  kind: ExerciseKind;
  questions: ExerciseQuestion[];
}

export interface ContentManifest {
  generatedAt: string;
  lessonCount: number;
  vocabCount: number;
  kanjiCount: number;
  exerciseSectionCount: number;
  exerciseQuestionCount: number;
}

// --- SRS & Progress Contracts ---

export type SrsItemType = "vocab" | "kanji";
export type SrsStateName = "New" | "Learning" | "Review" | "Relearning";
export type ReviewRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface SrsCardRecord {
  cardId: string;
  itemType: SrsItemType;
  lessonId: number;
  state: SrsStateName;
  due: string; // ISO
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  reps: number;
  lapses: number;
  mistakeCount: number;
  lastReviewAt: string | null;
}

export interface ReviewLogRecord {
  id?: number;
  cardId: string;
  rating: ReviewRating;
  mode: "flashcard" | "typing" | "practice";
  isCorrect: boolean;
  durationMs?: number;
  reviewedAt: string;
}

export type MemoryLevel = 1 | 2 | 3 | 4 | 5;

export interface StudyNoteRecord {
  cardId: string;
  note: string;
  flagged: boolean;
  tags: string[];
  updatedAt: string;
}

export interface MistakeRecord {
  questionId: string;
  lessonId: number;
  sectionId: string;
  wrongCount: number;
  lastWrongAt: string;
}

export interface QuizAttemptRecord {
  id?: number;
  lessonId: number;
  sectionId: string;
  score: number;
  total: number;
  wrongQuestionIds: string[];
  completedAt: string;
}

export interface DailyActivityRecord {
  dateKey: string; // YYYY-MM-DD
  reviewsCount: number;
  quizzesCount: number;
  conjugationCount: number;
}

export interface BackupPayloadV1 {
  schemaVersion: 1;
  exportedAt: string;
  srsCards: SrsCardRecord[];
  reviewLogs: ReviewLogRecord[];
  quizAttempts: QuizAttemptRecord[];
  dailyActivity: DailyActivityRecord[];
}

export interface BackupPayloadV2 {
  schemaVersion: 2;
  exportedAt: string;
  srsCards: SrsCardRecord[];
  reviewLogs: ReviewLogRecord[];
  quizAttempts: QuizAttemptRecord[];
  dailyActivity: DailyActivityRecord[];
  studyNotes: StudyNoteRecord[];
  mistakeQueue: MistakeRecord[];
}

export type BackupPayload = BackupPayloadV1 | BackupPayloadV2;
