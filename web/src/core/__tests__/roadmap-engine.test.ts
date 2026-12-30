import { describe, expect, it } from "vitest";
import {
  computeLessonProgress,
  computeRoadmapForecast,
  createDefaultStudyPlan,
  getNextBestAction,
  STUDY_PLAN_PRESETS,
} from "../roadmap-engine";
import { createInitialSrsCard } from "../srs-engine";
import type { ExerciseSection, LessonItem } from "../types";

const MOCK_LESSONS: LessonItem[] = [
  {
    id: 1,
    titleJp: "第1課",
    titleVi: "Giới thiệu bản thân",
    topic: "Giới thiệu",
    grammarMarkdown: "",
    vocabCount: 2,
    hasExercises: true,
  },
  {
    id: 2,
    titleJp: "第2課",
    titleVi: "Chỉ định đồ vật",
    topic: "Chỉ định",
    grammarMarkdown: "",
    vocabCount: 4,
    hasExercises: false,
  },
];

const MOCK_SECTIONS: ExerciseSection[] = [
  {
    id: "b1-s1",
    lessonId: 1,
    sectionNum: 1,
    title: "Trợ từ",
    instruction: "",
    kind: "fill_blank",
    questions: [],
  },
];

describe("roadmap-engine", () => {
  it("provides 3 default presets and creates a standard default plan", () => {
    expect(STUDY_PLAN_PRESETS.map((p) => p.id)).toEqual([
      "relaxed",
      "standard",
      "intensive",
    ]);
    const plan = createDefaultStudyPlan(10);
    expect(plan.presetId).toBe("standard");
    expect(plan.dailyReviewGoal).toBe(30);
    expect(plan.dailyNewWordsGoal).toBe(10);
  });

  it("computes per-lesson progress automatically from vocab SRS, quiz attempts and mistakes", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const cards = [
      createInitialSrsCard("v1", "vocab", 1, now),
      createInitialSrsCard("v2", "vocab", 1, now),
      createInitialSrsCard("v3", "vocab", 2, now),
    ];
    const attempts = [
      {
        lessonId: 1,
        sectionId: "b1-s1",
        score: 4,
        total: 5,
        wrongQuestionIds: ["q5"],
        completedAt: now.toISOString(),
      },
    ];
    const mistakes = [
      {
        questionId: "q5",
        lessonId: 1,
        sectionId: "b1-s1",
        wrongCount: 1,
        lastWrongAt: now.toISOString(),
      },
    ];

    const list = computeLessonProgress(
      MOCK_LESSONS,
      MOCK_SECTIONS,
      cards,
      attempts,
      mistakes
    );
    expect(list[0].completionPct).toBe(100);
    expect(list[0].mistakesCount).toBe(1);
    expect(list[1].vocabActive).toBe(1);
    expect(list[1].completionPct).toBe(25);
  });

  it("forecasts completion date and flags behind-schedule target date", () => {
    const today = new Date("2026-12-30T00:00:00.000Z");
    const plan = {
      ...createDefaultStudyPlan(2),
      currentLessonId: 1,
      targetLessonId: 2,
      daysPerLesson: 5,
      dailyNewWordsGoal: 2,
      targetDateIso: "2027-01-01", // only 2 days away
    };
    const progress = computeLessonProgress(MOCK_LESSONS, MOCK_SECTIONS, [], [], []);
    const forecast = computeRoadmapForecast(plan, progress, today);
    expect(forecast.remainingLessons).toBe(2);
    expect(forecast.remainingVocabToActivate).toBe(6);
    expect(forecast.estimatedDays).toBe(10);
    expect(forecast.isBehindTargetDate).toBe(true);
    expect(forecast.requiredDaysPerLesson).toBe(1);
  });

  it("prioritizes Next Best Action: SRS due -> Mistakes -> Current lesson vocab -> Quiz -> Drill", () => {
    const plan = { ...createDefaultStudyPlan(2), currentLessonId: 1 };
    const incompleteProgress = computeLessonProgress(
      MOCK_LESSONS,
      MOCK_SECTIONS,
      [],
      [],
      []
    );

    expect(getNextBestAction(plan, 5, 2, incompleteProgress).priority).toBe("srs");
    expect(getNextBestAction(plan, 0, 2, incompleteProgress).priority).toBe("mistakes");
    expect(getNextBestAction(plan, 0, 0, incompleteProgress).priority).toBe("vocab");

    // Vocab done, quiz not done -> quiz
    const now = new Date();
    const vocabDone = computeLessonProgress(
      MOCK_LESSONS,
      MOCK_SECTIONS,
      [
        createInitialSrsCard("v1", "vocab", 1, now),
        createInitialSrsCard("v2", "vocab", 1, now),
      ],
      [],
      []
    );
    expect(getNextBestAction(plan, 0, 0, vocabDone).priority).toBe("quiz");

    // Both done -> drill
    const allDone = computeLessonProgress(
      MOCK_LESSONS,
      MOCK_SECTIONS,
      [
        createInitialSrsCard("v1", "vocab", 1, now),
        createInitialSrsCard("v2", "vocab", 1, now),
      ],
      [
        {
          lessonId: 1,
          sectionId: "b1-s1",
          score: 5,
          total: 5,
          wrongQuestionIds: [],
          completedAt: now.toISOString(),
        },
      ],
      []
    );
    expect(getNextBestAction(plan, 0, 0, allDone).priority).toBe("drill");
  });
});
