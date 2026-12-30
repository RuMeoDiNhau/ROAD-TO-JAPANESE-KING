"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createDefaultStudyPlan,
  STUDY_PLAN_PRESETS,
  type StudyPlanConfig,
  type StudyPlanPresetId,
} from "@/core/roadmap-engine";

export type ThemeMode = "light" | "dark";
export type ReviewDirection = "jp-to-vi" | "vi-to-jp";
export type AutoPlayDelayMs = null | 0 | 500 | 1000;

interface StudyPreferences {
  theme: ThemeMode;
  showFurigana: boolean;
  showMeaning: boolean;
  showKanji: boolean;
  ttsRate: number;
  maxUnlockedLesson: number;
  reviewDirection: ReviewDirection;
  autoPlayDelayMs: AutoPlayDelayMs;
  soundFxEnabled: boolean;
  studyPlan: StudyPlanConfig;
  toggleTheme: () => void;
  toggleFurigana: () => void;
  toggleMeaning: () => void;
  toggleKanji: () => void;
  setTtsRate: (rate: number) => void;
  setMaxUnlockedLesson: (lesson: number) => void;
  setReviewDirection: (dir: ReviewDirection) => void;
  toggleReviewDirection: () => void;
  setAutoPlayDelayMs: (delay: AutoPlayDelayMs) => void;
  toggleSoundFx: () => void;
  applyStudyPreset: (presetId: Exclude<StudyPlanPresetId, "custom">) => void;
  updateStudyPlan: (patch: Partial<StudyPlanConfig>) => void;
}

const STORAGE_KEY = "minna-master-prefs-v1";

const PreferencesContext = createContext<StudyPreferences | null>(null);

export function StudyPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [showFurigana, setShowFurigana] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [showKanji, setShowKanji] = useState(true);
  const [ttsRate, setTtsRateState] = useState(0.92);
  const [maxUnlockedLesson, setMaxUnlockedLessonState] = useState(10);
  const [reviewDirection, setReviewDirectionState] = useState<ReviewDirection>("jp-to-vi");
  const [autoPlayDelayMs, setAutoPlayDelayMsState] = useState<AutoPlayDelayMs>(null);
  const [soundFxEnabled, setSoundFxEnabled] = useState(false);
  const [studyPlan, setStudyPlan] = useState<StudyPlanConfig>(() =>
    createDefaultStudyPlan(10)
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.theme === "dark" || parsed.theme === "light") setTheme(parsed.theme);
        if (typeof parsed.showFurigana === "boolean") setShowFurigana(parsed.showFurigana);
        if (typeof parsed.showMeaning === "boolean") setShowMeaning(parsed.showMeaning);
        if (typeof parsed.showKanji === "boolean") setShowKanji(parsed.showKanji);
        if (typeof parsed.ttsRate === "number") setTtsRateState(parsed.ttsRate);
        if (typeof parsed.maxUnlockedLesson === "number") {
          setMaxUnlockedLessonState(parsed.maxUnlockedLesson);
        }
        if (parsed.reviewDirection === "jp-to-vi" || parsed.reviewDirection === "vi-to-jp") {
          setReviewDirectionState(parsed.reviewDirection);
        }
        if (
          parsed.autoPlayDelayMs === null ||
          parsed.autoPlayDelayMs === 0 ||
          parsed.autoPlayDelayMs === 500 ||
          parsed.autoPlayDelayMs === 1000
        ) {
          setAutoPlayDelayMsState(parsed.autoPlayDelayMs);
        }
        if (typeof parsed.soundFxEnabled === "boolean") {
          setSoundFxEnabled(parsed.soundFxEnabled);
        }
        if (parsed.studyPlan && typeof parsed.studyPlan === "object") {
          setStudyPlan((prev) => ({
            ...prev,
            ...parsed.studyPlan,
          }));
          if (typeof parsed.studyPlan.currentLessonId === "number") {
            setMaxUnlockedLessonState(parsed.studyPlan.currentLessonId);
          }
        }
      }
    } catch {
      // Ignore corrupted localStorage preferences
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme,
          showFurigana,
          showMeaning,
          showKanji,
          ttsRate,
          maxUnlockedLesson,
          reviewDirection,
          autoPlayDelayMs,
          soundFxEnabled,
          studyPlan,
        })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [
    theme,
    showFurigana,
    showMeaning,
    showKanji,
    ttsRate,
    maxUnlockedLesson,
    reviewDirection,
    autoPlayDelayMs,
    soundFxEnabled,
    studyPlan,
    hydrated,
  ]);

  function applyStudyPreset(presetId: Exclude<StudyPlanPresetId, "custom">) {
    const preset = STUDY_PLAN_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStudyPlan((prev) => ({
      ...prev,
      presetId,
      dailyReviewGoal: preset.dailyReviewGoal,
      dailyNewWordsGoal: preset.dailyNewWordsGoal,
      daysPerLesson: preset.daysPerLesson,
    }));
  }

  function updateStudyPlan(patch: Partial<StudyPlanConfig>) {
    setStudyPlan((prev) => {
      const next: StudyPlanConfig = { ...prev, ...patch };
      const touchedMetrics =
        patch.dailyReviewGoal !== undefined ||
        patch.dailyNewWordsGoal !== undefined ||
        patch.daysPerLesson !== undefined;
      if (touchedMetrics && patch.presetId === undefined) {
        const matched = STUDY_PLAN_PRESETS.find(
          (p) =>
            p.dailyReviewGoal === next.dailyReviewGoal &&
            p.dailyNewWordsGoal === next.dailyNewWordsGoal &&
            p.daysPerLesson === next.daysPerLesson
        );
        next.presetId = matched ? matched.id : "custom";
      }
      if (patch.currentLessonId !== undefined) {
        setMaxUnlockedLessonState(patch.currentLessonId);
      }
      return next;
    });
  }

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        showFurigana,
        showMeaning,
        showKanji,
        ttsRate,
        maxUnlockedLesson,
        reviewDirection,
        autoPlayDelayMs,
        soundFxEnabled,
        studyPlan,
        toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
        toggleFurigana: () => setShowFurigana((v) => !v),
        toggleMeaning: () => setShowMeaning((v) => !v),
        toggleKanji: () => setShowKanji((v) => !v),
        setTtsRate: (rate) => setTtsRateState(rate),
        setMaxUnlockedLesson: (lesson) => {
          setMaxUnlockedLessonState(lesson);
          setStudyPlan((prev) => ({ ...prev, currentLessonId: lesson }));
        },
        setReviewDirection: (dir) => setReviewDirectionState(dir),
        toggleReviewDirection: () =>
          setReviewDirectionState((d) => (d === "jp-to-vi" ? "vi-to-jp" : "jp-to-vi")),
        setAutoPlayDelayMs: (delay) => setAutoPlayDelayMsState(delay),
        toggleSoundFx: () => setSoundFxEnabled((v) => !v),
        applyStudyPreset,
        updateStudyPlan,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function useStudyPreferences(): StudyPreferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("useStudyPreferences must be used within StudyPreferencesProvider");
  }
  return ctx;
}
