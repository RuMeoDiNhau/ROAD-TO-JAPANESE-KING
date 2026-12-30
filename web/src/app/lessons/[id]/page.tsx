import { notFound } from "next/navigation";
import React from "react";
import {
  getExercisesByLesson,
  getKanjiByMinnaLesson,
  getLessonById,
  getVocabByLesson,
  LESSONS,
} from "@/core/content";
import { LessonDetailClient } from "@/components/study/LessonDetailClient";

export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: String(l.id) }));
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const lessonId = Number(id);
  const lesson = getLessonById(lessonId);
  if (!lesson) notFound();

  const vocab = getVocabByLesson(lessonId);
  const kanji = getKanjiByMinnaLesson(lessonId);
  const exercises = getExercisesByLesson(lessonId);

  const idx = LESSONS.findIndex((l) => l.id === lessonId);
  const prevLessonId = idx > 0 ? LESSONS[idx - 1].id : null;
  const nextLessonId = idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1].id : null;

  return (
    <LessonDetailClient
      lesson={lesson}
      vocab={vocab}
      kanji={kanji}
      exercises={exercises}
      prevLessonId={prevLessonId}
      nextLessonId={nextLessonId}
    />
  );
}
