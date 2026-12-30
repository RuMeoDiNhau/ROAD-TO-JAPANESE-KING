import manifestData from "@/data/generated/manifest.json";
import lessonsData from "@/data/generated/lessons.json";
import vocabData from "@/data/generated/vocab.json";
import kanjiData from "@/data/generated/kanji.json";
import exercisesData from "@/data/generated/exercises.json";
import type {
  ContentManifest,
  ExerciseSection,
  KanjiItem,
  LessonItem,
  VocabItem,
} from "./types";

export const MANIFEST = manifestData as ContentManifest;
export const LESSONS = lessonsData as LessonItem[];
export const VOCAB_LIST = vocabData as VocabItem[];
export const KANJI_LIST = kanjiData as KanjiItem[];
export const EXERCISE_SECTIONS = exercisesData as ExerciseSection[];

export function getLessonById(id: number): LessonItem | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function getVocabByLesson(lessonId: number): VocabItem[] {
  return VOCAB_LIST.filter((v) => v.lessonId === lessonId);
}

export function getVocabById(id: string): VocabItem | undefined {
  return VOCAB_LIST.find((v) => v.id === id);
}

export function getKanjiByMinnaLesson(lessonId: number): KanjiItem[] {
  return KANJI_LIST.filter((k) => k.minnaLessons.includes(lessonId));
}

export function getKanjiById(id: string): KanjiItem | undefined {
  return KANJI_LIST.find((k) => k.id === id);
}

export function getExercisesByLesson(lessonId: number): ExerciseSection[] {
  return EXERCISE_SECTIONS.filter((e) => e.lessonId === lessonId);
}

export function getExerciseQuestionById(questionId: string) {
  for (const section of EXERCISE_SECTIONS) {
    const q = section.questions.find((item) => item.id === questionId);
    if (q) return { section, question: q };
  }
  return undefined;
}
