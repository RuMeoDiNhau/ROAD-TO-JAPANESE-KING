import type {
  ExerciseSection,
  LessonItem,
  MistakeRecord,
  QuizAttemptRecord,
  SrsCardRecord,
} from "./types";

export type StudyPlanPresetId = "relaxed" | "standard" | "intensive" | "custom";

export interface StudyPlanPreset {
  id: Exclude<StudyPlanPresetId, "custom">;
  label: string;
  subtitle: string;
  dailyReviewGoal: number;
  dailyNewWordsGoal: number;
  daysPerLesson: number;
}

export const STUDY_PLAN_PRESETS: StudyPlanPreset[] = [
  {
    id: "relaxed",
    label: "Nhẹ nhàng",
    subtitle: "~15 phút/ngày · Duy trì đều khi bận",
    dailyReviewGoal: 15,
    dailyNewWordsGoal: 5,
    daysPerLesson: 7,
  },
  {
    id: "standard",
    label: "Tiêu chuẩn",
    subtitle: "~25–30 phút/ngày · Cân bằng học & ôn",
    dailyReviewGoal: 30,
    dailyNewWordsGoal: 10,
    daysPerLesson: 4,
  },
  {
    id: "intensive",
    label: "Tăng tốc",
    subtitle: "~45–60 phút/ngày · Bứt tốc N5",
    dailyReviewGoal: 60,
    dailyNewWordsGoal: 20,
    daysPerLesson: 2,
  },
];

export interface StudyPlanConfig {
  presetId: StudyPlanPresetId;
  currentLessonId: number;
  targetLessonId: number;
  dailyReviewGoal: number;
  dailyNewWordsGoal: number;
  daysPerLesson: number;
  targetDateIso: string | null;
}

export function createDefaultStudyPlan(totalLessons: number = 10): StudyPlanConfig {
  const std = STUDY_PLAN_PRESETS[1];
  return {
    presetId: "standard",
    currentLessonId: Math.min(10, Math.max(1, totalLessons)),
    targetLessonId: Math.max(1, totalLessons),
    dailyReviewGoal: std.dailyReviewGoal,
    dailyNewWordsGoal: std.dailyNewWordsGoal,
    daysPerLesson: std.daysPerLesson,
    targetDateIso: null,
  };
}

export interface LessonProgressSummary {
  lessonId: number;
  titleVi: string;
  vocabActive: number;
  vocabTotal: number;
  sectionsDone: number;
  sectionsTotal: number;
  mistakesCount: number;
  completionPct: number;
}

export function computeLessonProgress(
  lessons: LessonItem[],
  exerciseSections: ExerciseSection[],
  cards: SrsCardRecord[],
  attempts: QuizAttemptRecord[],
  mistakes: MistakeRecord[]
): LessonProgressSummary[] {
  const activeByLesson = new Map<number, number>();
  for (const c of cards) {
    if (c.itemType === "vocab") {
      activeByLesson.set(c.lessonId, (activeByLesson.get(c.lessonId) ?? 0) + 1);
    }
  }

  const totalSectionsByLesson = new Map<number, number>();
  for (const sec of exerciseSections) {
    totalSectionsByLesson.set(
      sec.lessonId,
      (totalSectionsByLesson.get(sec.lessonId) ?? 0) + 1
    );
  }

  const doneSectionsByLesson = new Map<number, Set<string>>();
  for (const att of attempts) {
    let set = doneSectionsByLesson.get(att.lessonId);
    if (!set) {
      set = new Set<string>();
      doneSectionsByLesson.set(att.lessonId, set);
    }
    set.add(att.sectionId);
  }

  const mistakesByLesson = new Map<number, number>();
  for (const m of mistakes) {
    mistakesByLesson.set(m.lessonId, (mistakesByLesson.get(m.lessonId) ?? 0) + 1);
  }

  return lessons.map((lesson) => {
    const vocabActive = Math.min(lesson.vocabCount, activeByLesson.get(lesson.id) ?? 0);
    const vocabTotal = lesson.vocabCount;
    const sectionsTotal = totalSectionsByLesson.get(lesson.id) ?? 0;
    const sectionsDone = Math.min(
      sectionsTotal,
      doneSectionsByLesson.get(lesson.id)?.size ?? 0
    );
    const mistakesCount = mistakesByLesson.get(lesson.id) ?? 0;

    const vocabRatio = vocabTotal > 0 ? vocabActive / vocabTotal : 1;
    const quizRatio = sectionsTotal > 0 ? sectionsDone / sectionsTotal : 1;
    const completionPct =
      sectionsTotal > 0
        ? Math.round((vocabRatio * 0.6 + quizRatio * 0.4) * 100)
        : Math.round(vocabRatio * 100);

    return {
      lessonId: lesson.id,
      titleVi: lesson.titleVi,
      vocabActive,
      vocabTotal,
      sectionsDone,
      sectionsTotal,
      mistakesCount,
      completionPct,
    };
  });
}

export interface RoadmapForecast {
  remainingLessons: number;
  remainingVocabToActivate: number;
  estimatedDays: number;
  estimatedFinishDateIso: string;
  requiredDaysPerLesson: number | null;
  isBehindTargetDate: boolean;
}

export function computeRoadmapForecast(
  plan: StudyPlanConfig,
  progressList: LessonProgressSummary[],
  today: Date = new Date()
): RoadmapForecast {
  const scoped = progressList.filter((p) => p.lessonId <= plan.targetLessonId);
  const remainingLessons = scoped.filter((p) => p.completionPct < 100).length;
  const remainingVocabToActivate = scoped.reduce(
    (sum, p) => sum + Math.max(0, p.vocabTotal - p.vocabActive),
    0
  );

  const daysByLessonPace = remainingLessons * Math.max(1, plan.daysPerLesson);
  const daysByNewWords =
    plan.dailyNewWordsGoal > 0
      ? Math.ceil(remainingVocabToActivate / plan.dailyNewWordsGoal)
      : 0;
  const estimatedDays = Math.max(daysByLessonPace, daysByNewWords);

  const finishDate = new Date(today);
  finishDate.setDate(finishDate.getDate() + estimatedDays);
  const estimatedFinishDateIso = finishDate.toISOString().slice(0, 10);

  let requiredDaysPerLesson: number | null = null;
  let isBehindTargetDate = false;

  if (plan.targetDateIso && remainingLessons > 0) {
    const targetMs = new Date(`${plan.targetDateIso}T00:00:00`).getTime();
    const todayStart = new Date(today.toISOString().slice(0, 10) + "T00:00:00").getTime();
    const daysLeft = Math.max(1, Math.ceil((targetMs - todayStart) / 86400000));
    requiredDaysPerLesson = Number((daysLeft / remainingLessons).toFixed(1));
    isBehindTargetDate = estimatedDays > daysLeft;
  }

  return {
    remainingLessons,
    remainingVocabToActivate,
    estimatedDays,
    estimatedFinishDateIso,
    requiredDaysPerLesson,
    isBehindTargetDate,
  };
}

export interface NextBestAction {
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  priority: "srs" | "mistakes" | "vocab" | "quiz" | "drill";
}

export function getNextBestAction(
  plan: StudyPlanConfig,
  dueCount: number,
  mistakesCount: number,
  progressList: LessonProgressSummary[]
): NextBestAction {
  if (dueCount > 0) {
    return {
      title: `Ôn ${dueCount} thẻ SRS đang đến hạn`,
      description:
        "Ưu tiên số 1 trong ngày: giữ trí nhớ đúng thời điểm vàng trước khi nạp kiến thức mới.",
      href: "/review",
      ctaLabel: "Vào ôn SRS ngay",
      priority: "srs",
    };
  }

  if (mistakesCount > 0) {
    return {
      title: `Xử lý ${mistakesCount} câu trong Kho câu sai`,
      description:
        "Gỡ sạch các lỗi trợ từ và chia thể vừa mắc để không lặp lại ở bài sau.",
      href: "/mistakes",
      ctaLabel: "Mở Kho câu sai",
      priority: "mistakes",
    };
  }

  const current = progressList.find((p) => p.lessonId === plan.currentLessonId);
  if (current && current.vocabActive < current.vocabTotal) {
    const missing = current.vocabTotal - current.vocabActive;
    const takeNow = Math.min(missing, plan.dailyNewWordsGoal);
    return {
      title: `Nạp thêm ${takeNow} từ mới Bài ${current.lessonId} vào SRS`,
      description: `Bài ${current.lessonId} (${current.titleVi}) hiện đã kích hoạt ${current.vocabActive}/${current.vocabTotal} từ.`,
      href: `/lessons/${current.lessonId}`,
      ctaLabel: `Mở Bài ${current.lessonId}`,
      priority: "vocab",
    };
  }

  if (current && current.sectionsTotal > 0 && current.sectionsDone < current.sectionsTotal) {
    return {
      title: `Làm bài tập tương tác Bài ${current.lessonId}`,
      description: `Bạn đã hoàn thành ${current.sectionsDone}/${current.sectionsTotal} phần bài tập của bài này.`,
      href: `/lessons/${current.lessonId}`,
      ctaLabel: `Làm bài tập Bài ${current.lessonId}`,
      priority: "quiz",
    };
  }

  return {
    title: `Luyện phản xạ Chia thể (Bài 1 → Bài ${plan.currentLessonId})`,
    description:
      "Thẻ SRS và bài tập mốc hiện tại đã ổn. Dành 5–10 phút luyện chia thể hoặc đổi gió bằng Minigames.",
    href: "/conjugation",
    ctaLabel: "Vào phòng Chia thể",
    priority: "drill",
  };
}
