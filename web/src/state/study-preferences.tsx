"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

interface StudyPreferences {
  theme: ThemeMode;
  showFurigana: boolean;
  showMeaning: boolean;
  showKanji: boolean;
  ttsRate: number;
  maxUnlockedLesson: number;
  toggleTheme: () => void;
  toggleFurigana: () => void;
  toggleMeaning: () => void;
  toggleKanji: () => void;
  setTtsRate: (rate: number) => void;
  setMaxUnlockedLesson: (lesson: number) => void;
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
        })
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [theme, showFurigana, showMeaning, showKanji, ttsRate, maxUnlockedLesson, hydrated]);

  return (
    <PreferencesContext.Provider
      value={{
        theme,
        showFurigana,
        showMeaning,
        showKanji,
        ttsRate,
        maxUnlockedLesson,
        toggleTheme: () => setTheme((t) => (t === "light" ? "dark" : "light")),
        toggleFurigana: () => setShowFurigana((v) => !v),
        toggleMeaning: () => setShowMeaning((v) => !v),
        toggleKanji: () => setShowKanji((v) => !v),
        setTtsRate: (rate) => setTtsRateState(rate),
        setMaxUnlockedLesson: (lesson) => setMaxUnlockedLessonState(lesson),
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
