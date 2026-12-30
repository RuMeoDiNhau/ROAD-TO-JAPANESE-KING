"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Heart, RotateCcw, Volume2 } from "lucide-react";
import { LESSONS, VOCAB_LIST } from "@/core/content";
import { speakJapanese } from "@/core/audio-tts";
import {
  playCompleteSfx,
  playCorrectSfx,
  playWrongSfx,
} from "@/core/sound-fx";
import type { VocabItem } from "@/core/types";
import { useStudyPreferences } from "@/state/study-preferences";

type MinigameMode = "mix_match" | "hangman";

interface MatchTile {
  uid: string;
  pairId: string;
  kind: "jp" | "vi";
  text: string;
  subText?: string;
}

const DISTRACTOR_KANA = [
  "あ", "い", "う", "え", "お", "か", "き", "く", "け", "こ",
  "さ", "し", "す", "せ", "そ", "た", "ち", "つ", "て", "と",
  "な", "に", "ぬ", "ね", "の", "は", "ひ", "ふ", "へ", "ほ",
  "ま", "み", "む", "め", "も", "ら", "り", "る", "れ", "ろ",
  "ん", "が", "じ", "だ", "で", "ど", "ば", "び", "ぶ", "べ",
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cleanKanaTarget(kana: string): string {
  return kana
    .replace(/（[^）]*）/g, "")
    .replace(/\([^)]*\)/g, "")
    .replace(/[～~—\-\s\u3000・、。]/g, "")
    .split(/[\/／]/)[0]
    .trim();
}

export function MinigamesWorkbench() {
  const prefs = useStudyPreferences();
  const [game, setGame] = useState<MinigameMode>("mix_match");
  const [maxLesson, setMaxLesson] = useState<number>(prefs.studyPlan.currentLessonId);

  useEffect(() => {
    setMaxLesson(prefs.studyPlan.currentLessonId);
  }, [prefs.studyPlan.currentLessonId]);

  const scopedVocab = useMemo(
    () => VOCAB_LIST.filter((v) => v.lessonId <= maxLesson),
    [maxLesson]
  );

  // --- Mix & Match state ---
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<Set<string>>(new Set());
  const [wrongPairUids, setWrongPairUids] = useState<string[]>([]);
  const [matchErrors, setMatchErrors] = useState(0);
  const [matchStartedAt, setMatchStartedAt] = useState<number>(Date.now());
  const [matchElapsedSec, setMatchElapsedSec] = useState<number | null>(null);

  const startMixMatch = useCallback(() => {
    const picked = shuffle(scopedVocab).slice(0, 6);
    const built: MatchTile[] = [];
    for (const v of picked) {
      built.push({
        uid: `jp-${v.id}`,
        pairId: v.id,
        kind: "jp",
        text: (prefs.showKanji && v.kanji) || v.kana,
        subText: prefs.showKanji && v.kanji ? v.kana : undefined,
      });
      built.push({
        uid: `vi-${v.id}`,
        pairId: v.id,
        kind: "vi",
        text: v.meaning,
      });
    }
    setTiles(shuffle(built));
    setSelectedUids([]);
    setMatchedPairIds(new Set());
    setWrongPairUids([]);
    setMatchErrors(0);
    setMatchStartedAt(Date.now());
    setMatchElapsedSec(null);
  }, [scopedVocab, prefs.showKanji]);

  useEffect(() => {
    startMixMatch();
  }, [startMixMatch]);

  function handleSelectTile(tile: MatchTile) {
    if (matchedPairIds.has(tile.pairId) || wrongPairUids.length > 0) return;
    if (selectedUids.includes(tile.uid)) {
      setSelectedUids([]);
      return;
    }

    if (selectedUids.length === 0) {
      setSelectedUids([tile.uid]);
      return;
    }

    const firstTile = tiles.find((t) => t.uid === selectedUids[0]);
    if (!firstTile) {
      setSelectedUids([tile.uid]);
      return;
    }

    if (firstTile.pairId === tile.pairId && firstTile.kind !== tile.kind) {
      const nextMatched = new Set(matchedPairIds);
      nextMatched.add(tile.pairId);
      setMatchedPairIds(nextMatched);
      setSelectedUids([]);
      if (nextMatched.size === tiles.length / 2) {
        setMatchElapsedSec(
          Number(((Date.now() - matchStartedAt) / 1000).toFixed(1))
        );
        playCompleteSfx(prefs.soundFxEnabled);
      } else {
        playCorrectSfx(prefs.soundFxEnabled);
      }
    } else {
      setMatchErrors((e) => e + 1);
      setWrongPairUids([firstTile.uid, tile.uid]);
      setSelectedUids([]);
      playWrongSfx(prefs.soundFxEnabled);
      window.setTimeout(() => setWrongPairUids([]), 450);
    }
  }

  // --- Hangman state ---
  const [hangmanWord, setHangmanWord] = useState<VocabItem | null>(null);
  const [hangmanChars, setHangmanChars] = useState<string[]>([]);
  const [guessedChars, setGuessedChars] = useState<Set<string>>(new Set());
  const [lives, setLives] = useState(5);
  const [keyboardChars, setKeyboardChars] = useState<string[]>([]);

  const startHangman = useCallback(() => {
    const candidates = scopedVocab.filter((v) => {
      const c = cleanKanaTarget(v.kana);
      return c.length >= 2 && c.length <= 7;
    });
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? scopedVocab[0];
    if (!picked) return;
    const chars = Array.from(cleanKanaTarget(picked.kana));
    const uniqueTarget = Array.from(new Set(chars));
    const extras = shuffle(
      DISTRACTOR_KANA.filter((k) => !uniqueTarget.includes(k))
    ).slice(0, Math.max(8, 16 - uniqueTarget.length));

    setHangmanWord(picked);
    setHangmanChars(chars);
    setGuessedChars(new Set());
    setLives(5);
    setKeyboardChars(shuffle([...uniqueTarget, ...extras]));
  }, [scopedVocab]);

  useEffect(() => {
    startHangman();
  }, [startHangman]);

  const hangmanWon =
    hangmanChars.length > 0 && hangmanChars.every((ch) => guessedChars.has(ch));
  const hangmanLost = lives <= 0 && !hangmanWon;

  function handleGuessChar(ch: string) {
    if (guessedChars.has(ch) || hangmanWon || hangmanLost) return;
    const nextGuessed = new Set(guessedChars);
    nextGuessed.add(ch);
    setGuessedChars(nextGuessed);

    if (hangmanChars.includes(ch)) {
      const nowWon = hangmanChars.every((c) => nextGuessed.has(c));
      if (nowWon) playCompleteSfx(prefs.soundFxEnabled);
      else playCorrectSfx(prefs.soundFxEnabled);
    } else {
      setLives((l) => Math.max(0, l - 1));
      playWrongSfx(prefs.soundFxEnabled);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Luyện nhanh (Minigames)</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Đổi gió luyện phản xạ từ vựng & cách đọc Kana · Không ảnh hưởng đến lịch FSRS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={maxLesson}
            onChange={(e) => setMaxLesson(Number(e.target.value))}
            className="h-9 rounded-lg px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                Phạm vi: Bài 1 → Bài {l.id}
              </option>
            ))}
          </select>

          <div
            className="flex rounded-lg p-0.5"
            style={{
              backgroundColor: "var(--bg-raised)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <button
              type="button"
              onClick={() => setGame("mix_match")}
              className="h-8 cursor-pointer rounded-md px-3 text-[13px]"
              style={{
                backgroundColor: game === "mix_match" ? "var(--bg-card)" : "transparent",
                color: game === "mix_match" ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              Mix & Match
            </button>
            <button
              type="button"
              onClick={() => setGame("hangman")}
              className="h-8 cursor-pointer rounded-md px-3 text-[13px]"
              style={{
                backgroundColor: game === "hangman" ? "var(--bg-card)" : "transparent",
                color: game === "hangman" ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              Đoán âm Kana
            </button>
          </div>
        </div>
      </div>

      {/* MIX & MATCH */}
      {game === "mix_match" && (
        <div className="space-y-4">
          <div
            className="font-mono-num flex flex-wrap items-center justify-between gap-2 rounded-xl px-5 py-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            <div className="flex items-center gap-6">
              <span>
                Đã ghép: <strong style={{ color: "var(--text-primary)" }}>{matchedPairIds.size}/6</strong>
              </span>
              <span>
                Nhầm: <strong style={{ color: matchErrors > 0 ? "var(--negative)" : "var(--text-primary)" }}>{matchErrors}</strong>
              </span>
              {matchElapsedSec !== null && (
                <span>
                  Hoàn thành: <strong style={{ color: "var(--positive)" }}>{matchElapsedSec}s</strong>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={startMixMatch}
              className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px]"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-primary)",
              }}
            >
              <RotateCcw size={13} strokeWidth={1.5} />
              <span>Ván mới</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {tiles.map((tile) => {
              const isMatched = matchedPairIds.has(tile.pairId);
              const isSelected = selectedUids.includes(tile.uid);
              const isWrong = wrongPairUids.includes(tile.uid);

              return (
                <button
                  key={tile.uid}
                  type="button"
                  disabled={isMatched}
                  onClick={() => handleSelectTile(tile)}
                  className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl p-4 text-center transition-all duration-150 disabled:cursor-default disabled:opacity-30"
                  style={{
                    backgroundColor: isWrong
                      ? "var(--negative-soft)"
                      : isSelected
                      ? "var(--accent-soft)"
                      : "var(--bg-card)",
                    border: isWrong
                      ? "1px solid var(--negative)"
                      : isSelected
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  <span className={tile.kind === "jp" ? "font-jp text-[18px] font-medium" : "text-[14px]"}>
                    {tile.text}
                  </span>
                  {tile.subText && (
                    <span className="font-jp mt-1 text-[12px]" style={{ color: "var(--text-muted)" }}>
                      {tile.subText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* HANGMAN */}
      {game === "hangman" && hangmanWord && (
        <div
          className="mx-auto max-w-2xl space-y-6 rounded-2xl p-8"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-mono-num" style={{ color: "var(--text-muted)" }}>
              Bài {hangmanWord.lessonId} · Đoán cách đọc Kana
            </span>
            <div className="flex items-center gap-1" aria-label={`Còn ${lives} mạng`}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Heart
                  key={i}
                  size={15}
                  strokeWidth={1.5}
                  fill={i < lives ? "var(--negative)" : "none"}
                  style={{ color: i < lives ? "var(--negative)" : "var(--border-strong)" }}
                />
              ))}
            </div>
          </div>

          <div className="text-center">
            {hangmanWord.kanji && (
              <div className="font-jp text-[36px] font-normal">{hangmanWord.kanji}</div>
            )}
            <div className="mt-2 text-[20px] font-medium">{hangmanWord.meaning}</div>

            {/* Masked Kana slots */}
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {hangmanChars.map((ch, idx) => {
                const revealed = guessedChars.has(ch) || hangmanLost;
                return (
                  <span
                    key={idx}
                    className="font-jp flex h-12 w-12 items-center justify-center rounded-xl text-[22px] font-medium"
                    style={{
                      backgroundColor: revealed ? "var(--bg-raised)" : "var(--bg-page)",
                      color:
                        hangmanLost && !guessedChars.has(ch)
                          ? "var(--negative)"
                          : "var(--text-primary)",
                      border: "1px solid var(--border-strong)",
                    }}
                  >
                    {revealed ? ch : ""}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Result banner */}
          {(hangmanWon || hangmanLost) && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-[14px]"
              style={{
                backgroundColor: hangmanWon ? "var(--positive-soft)" : "var(--negative-soft)",
              }}
            >
              <div className="font-medium">
                {hangmanWon ? "Chính xác!" : "Hết lượt!"} Đáp án:{" "}
                <span className="font-jp">{hangmanWord.kana}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakJapanese(hangmanWord.kana, prefs.ttsRate)}
                  className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[12px]"
                  style={{ backgroundColor: "var(--bg-card)" }}
                >
                  <Volume2 size={13} strokeWidth={1.5} />
                  <span>Nghe</span>
                </button>
                <button
                  type="button"
                  onClick={startHangman}
                  className="h-8 cursor-pointer rounded-lg px-3.5 text-[12px] font-medium"
                  style={{
                    backgroundColor: "var(--btn-primary-bg)",
                    color: "var(--btn-primary-text)",
                  }}
                >
                  Từ tiếp theo
                </button>
              </div>
            </div>
          )}

          {/* Kana Keyboard */}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {keyboardChars.map((ch) => {
              const used = guessedChars.has(ch);
              const isHit = used && hangmanChars.includes(ch);
              const isMiss = used && !hangmanChars.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  disabled={used || hangmanWon || hangmanLost}
                  onClick={() => handleGuessChar(ch)}
                  className="font-jp h-11 cursor-pointer rounded-lg text-[18px] transition-colors duration-150 disabled:cursor-default"
                  style={{
                    backgroundColor: isHit
                      ? "var(--positive-soft)"
                      : isMiss
                      ? "var(--negative-soft)"
                      : "var(--bg-raised)",
                    color: isHit
                      ? "var(--positive)"
                      : isMiss
                      ? "var(--negative)"
                      : "var(--text-primary)",
                    border: "1px solid var(--border-hairline)",
                    opacity: used ? 0.55 : 1,
                  }}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
