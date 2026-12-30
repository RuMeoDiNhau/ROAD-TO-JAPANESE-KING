"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import * as wanakana from "wanakana";
import { AlertTriangle, Check, CheckCircle2, RotateCcw } from "lucide-react";
import { getExerciseQuestionById } from "@/core/content";
import { gradeFillBlankDetailed, gradeWordOrder } from "@/core/quiz-grader";
import { playCorrectSfx, playWrongSfx } from "@/core/sound-fx";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import type { ExerciseQuestion, ExerciseSection, MistakeRecord } from "@/core/types";
import { MarkdownLessonView } from "@/components/study/MarkdownLessonView";
import { useStudyPreferences } from "@/state/study-preferences";

interface ResolvedMistakeItem {
  record: MistakeRecord;
  section: ExerciseSection;
  question: ExerciseQuestion;
}

export function MistakesWorkbench() {
  const prefs = useStudyPreferences();
  const [items, setItems] = useState<ResolvedMistakeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoKana, setAutoKana] = useState(true);
  const [fillInputs, setFillInputs] = useState<Record<string, string[]>>({});
  const [mcqSelected, setMcqSelected] = useState<Record<string, string>>({});
  const [wordBankSelected, setWordBankSelected] = useState<Record<string, number[]>>({});
  const [selfRevealed, setSelfRevealed] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<
    Record<string, { status: "correct" | "wrong" | "near_miss" }>
  >({});

  const loadMistakes = useCallback(async () => {
    setLoading(true);
    const list = await getProgressRepository().getMistakes();
    const resolved: ResolvedMistakeItem[] = [];
    for (const rec of list) {
      const found = getExerciseQuestionById(rec.questionId);
      if (found) {
        resolved.push({
          record: rec,
          section: found.section,
          question: found.question,
        });
      }
    }
    setItems(resolved);
    setFeedback({});
    setFillInputs({});
    setMcqSelected({});
    setWordBankSelected({});
    setSelfRevealed({});
    setLoading(false);
  }, []);

  useEffect(() => {
    loadMistakes();
  }, [loadMistakes]);

  async function markResolved(questionId: string) {
    await getProgressRepository().resolveMistake(questionId);
    playCorrectSfx(prefs.soundFxEnabled);
    setItems((prev) => prev.filter((it) => it.question.id !== questionId));
  }

  async function handleCheck(item: ResolvedMistakeItem) {
    const q = item.question;
    if (q.kind === "multiple_choice") {
      const ok = (mcqSelected[q.id] ?? "").toUpperCase() === q.answer.toUpperCase();
      if (ok) {
        await markResolved(q.id);
      } else {
        playWrongSfx(prefs.soundFxEnabled);
        setFeedback((prev) => ({ ...prev, [q.id]: { status: "wrong" } }));
      }
      return;
    }

    if (q.kind === "fill_blank") {
      const expectedList = q.answers ?? [q.answer];
      const userList = fillInputs[q.id] ?? Array(expectedList.length).fill("");
      const details = expectedList.map((exp, idx) =>
        gradeFillBlankDetailed(userList[idx] ?? "", exp)
      );
      const allCorrect = details.every((d) => d.isCorrect);
      const hasNearMiss = !allCorrect && details.every((d) => d.isCorrect || d.nearMiss);
      if (allCorrect) {
        await markResolved(q.id);
      } else {
        playWrongSfx(prefs.soundFxEnabled);
        setFeedback((prev) => ({
          ...prev,
          [q.id]: { status: hasNearMiss ? "near_miss" : "wrong" },
        }));
      }
      return;
    }

    if (q.kind === "word_order") {
      const idxs = wordBankSelected[q.id] ?? [];
      const chosen = idxs.map((i) => (q.tokens ?? [])[i] ?? "");
      if (gradeWordOrder(chosen, q.answer)) {
        await markResolved(q.id);
      } else {
        playWrongSfx(prefs.soundFxEnabled);
        setFeedback((prev) => ({ ...prev, [q.id]: { status: "wrong" } }));
      }
    }
  }

  function handleFillChange(qId: string, blankIdx: number, raw: string, blankCount: number) {
    const val = autoKana ? wanakana.toKana(raw, { IMEMode: true }) : raw;
    setFillInputs((prev) => {
      const arr = [...(prev[qId] ?? Array(blankCount).fill(""))];
      arr[blankIdx] = val;
      return { ...prev, [qId]: arr };
    });
  }

  function toggleWordToken(qId: string, tokenIdx: number) {
    setWordBankSelected((prev) => {
      const cur = prev[qId] ?? [];
      if (cur.includes(tokenIdx)) {
        return { ...prev, [qId]: cur.filter((i) => i !== tokenIdx) };
      }
      return { ...prev, [qId]: [...cur, tokenIdx] };
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-normal">Kho câu sai</h1>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Tự động gom các câu từng làm sai từ Bài 1–10 · Trả lời đúng sẽ rút khỏi hàng đợi
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            className="flex cursor-pointer items-center gap-2 text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            <input
              type="checkbox"
              checked={autoKana}
              onChange={(e) => setAutoKana(e.target.checked)}
            />
            <span>Tự chuyển Romaji → Kana</span>
          </label>
          <button
            type="button"
            onClick={loadMistakes}
            className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px]"
            style={{
              backgroundColor: "var(--bg-card)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-hairline)",
            }}
          >
            <RotateCcw size={14} strokeWidth={1.5} />
            <span>Tải lại</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div
          className="flex h-56 items-center justify-center rounded-xl text-[14px]"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          Đang tải kho câu sai
        </div>
      ) : items.length === 0 ? (
        <div
          className="rounded-xl p-10 text-center"
          style={{
            backgroundColor: "var(--bg-card)",
            border: "1px solid var(--border-hairline)",
          }}
        >
          <CheckCircle2
            size={28}
            strokeWidth={1.5}
            className="mx-auto"
            style={{ color: "var(--positive)" }}
          />
          <div className="mt-3 text-[17px] font-medium">Kho câu sai đang trống</div>
          <p className="mt-1 text-[14px]" style={{ color: "var(--text-secondary)" }}>
            Mọi câu từng làm sai đã được xử lý sạch, hoặc bạn chưa làm bài tập tương tác nào.
          </p>
          <Link
            href="/lessons"
            className="mt-5 inline-flex h-9 items-center rounded-lg px-4 text-[13px] font-medium"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            Mở danh sách bài học
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const { question: q, section, record } = item;
            const fb = feedback[q.id];
            return (
              <div
                key={q.id}
                className="space-y-3 rounded-xl p-5"
                style={{
                  backgroundColor: "var(--bg-card)",
                  border:
                    fb?.status === "near_miss"
                      ? "1px solid #d97706"
                      : fb?.status === "wrong"
                      ? "1px solid var(--negative)"
                      : "1px solid var(--border-hairline)",
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-2 text-[12px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span className="font-mono-num">
                    Bài {record.lessonId} · Phần {section.sectionNum}: {section.title}
                  </span>
                  <span className="font-mono-num" style={{ color: "var(--negative)" }}>
                    Từng sai {record.wrongCount} lần
                  </span>
                </div>

                {/* FILL BLANK */}
                {q.kind === "fill_blank" && (
                  <div className="font-jp flex flex-wrap items-center gap-1.5 text-[15px] leading-relaxed">
                    {q.prompt.split(/\(\s+\)/).map((chunk, idx, arr) => {
                      const blankCount = q.blankCount ?? 1;
                      const val = (fillInputs[q.id] ?? [])[idx] ?? "";
                      return (
                        <React.Fragment key={idx}>
                          <span>{chunk}</span>
                          {idx < arr.length - 1 && (
                            <span className="inline-flex items-center gap-1">
                              <input
                                type="text"
                                value={val}
                                onChange={(e) =>
                                  handleFillChange(q.id, idx, e.target.value, blankCount)
                                }
                                placeholder="..."
                                className="font-jp h-8 w-28 rounded-md px-2 text-center text-[14px]"
                                style={{
                                  backgroundColor: "var(--bg-raised)",
                                  color: "var(--text-primary)",
                                  border: "1px solid var(--border-strong)",
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleFillChange(q.id, idx, "∅", blankCount)
                                }
                                className="font-mono-num h-7 cursor-pointer rounded px-1.5 text-[12px]"
                                style={{
                                  backgroundColor: "var(--bg-page)",
                                  color: "var(--text-muted)",
                                  border: "1px solid var(--border-hairline)",
                                }}
                              >
                                ∅
                              </button>
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}

                {/* MULTIPLE CHOICE */}
                {q.kind === "multiple_choice" && (
                  <div className="space-y-2.5">
                    <div className="font-jp text-[15px]">{q.prompt}</div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(q.options ?? []).map((opt) => {
                        const chosen = mcqSelected[q.id] === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              setMcqSelected((prev) => ({ ...prev, [q.id]: opt.key }))
                            }
                            className="font-jp flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[14px]"
                            style={{
                              backgroundColor: chosen ? "var(--bg-raised)" : "transparent",
                              border: chosen
                                ? "1px solid var(--accent)"
                                : "1px solid var(--border-hairline)",
                            }}
                          >
                            <span className="font-mono-num text-[12px]" style={{ color: "var(--text-muted)" }}>
                              {opt.key}.
                            </span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* WORD ORDER */}
                {q.kind === "word_order" && (
                  <div className="space-y-2.5">
                    <div
                      className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg px-3 py-2"
                      style={{
                        backgroundColor: "var(--bg-page)",
                        border: "1px dashed var(--border-strong)",
                      }}
                    >
                      {(wordBankSelected[q.id] ?? []).map((tIdx) => (
                        <button
                          key={tIdx}
                          type="button"
                          onClick={() => toggleWordToken(q.id, tIdx)}
                          className="font-jp cursor-pointer rounded-md px-2.5 py-1 text-[14px]"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                            border: "1px solid var(--accent)",
                          }}
                        >
                          {(q.tokens ?? [])[tIdx]}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(q.tokens ?? []).map((tok, tIdx) => {
                        const used = (wordBankSelected[q.id] ?? []).includes(tIdx);
                        return (
                          <button
                            key={tIdx}
                            type="button"
                            disabled={used}
                            onClick={() => toggleWordToken(q.id, tIdx)}
                            className="font-jp cursor-pointer rounded-md px-3 py-1 text-[14px] disabled:opacity-35"
                            style={{
                              backgroundColor: "var(--bg-raised)",
                              border: "1px solid var(--border-hairline)",
                            }}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SELF CHECK */}
                {q.kind === "self_check" && (
                  <div className="space-y-2.5">
                    {q.isMarkdownBlock ? (
                      <MarkdownLessonView markdown={q.prompt} />
                    ) : (
                      <div className="font-jp text-[15px]">{q.prompt}</div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelfRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="h-8 cursor-pointer rounded-lg px-3 text-[13px]"
                        style={{
                          backgroundColor: "var(--bg-raised)",
                          border: "1px solid var(--border-hairline)",
                        }}
                      >
                        {selfRevealed[q.id] ? "Ẩn đáp án" : "Xem đáp án"}
                      </button>
                      {selfRevealed[q.id] && (
                        <button
                          type="button"
                          onClick={() => markResolved(q.id)}
                          className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-3 text-[13px] font-medium"
                          style={{
                            backgroundColor: "var(--positive-soft)",
                            color: "var(--positive)",
                            border: "1px solid var(--positive)",
                          }}
                        >
                          <Check size={14} strokeWidth={1.5} />
                          <span>Đã nắm vững (rút khỏi kho sai)</span>
                        </button>
                      )}
                    </div>
                    {selfRevealed[q.id] && (
                      <div
                        className="rounded-lg p-3 text-[14px]"
                        style={{ backgroundColor: "var(--bg-raised)" }}
                      >
                        {q.isMarkdownBlock ? (
                          <MarkdownLessonView markdown={q.answer} />
                        ) : (
                          <div className="font-jp">{q.answer}</div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Feedback & Self-decision on near-miss */}
                {fb && (
                  <div
                    className="rounded-lg px-3.5 py-2.5 text-[13px]"
                    style={{
                      backgroundColor:
                        fb.status === "near_miss"
                          ? "rgba(217, 119, 6, 0.12)"
                          : "var(--negative-soft)",
                    }}
                  >
                    {fb.status === "near_miss" && (
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: "#b45309" }}>
                          <AlertTriangle size={14} strokeWidth={1.5} />
                          Gần đúng (sai 1 ký tự) — bạn tự quyết định:
                        </span>
                        <button
                          type="button"
                          onClick={() => markResolved(q.id)}
                          className="h-7 cursor-pointer rounded-md px-2.5 text-[12px] font-medium"
                          style={{
                            backgroundColor: "var(--positive)",
                            color: "#ffffff",
                          }}
                        >
                          Chấp nhận là đúng
                        </button>
                      </div>
                    )}
                    <div className="font-jp font-medium">Đáp án đúng: {q.answer}</div>
                    {q.explanation && (
                      <div className="mt-1" style={{ color: "var(--text-secondary)" }}>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                )}

                {q.kind !== "self_check" && (
                  <div>
                    <button
                      type="button"
                      onClick={() => handleCheck(item)}
                      className="h-8 cursor-pointer rounded-lg px-4 text-[13px] font-medium"
                      style={{
                        backgroundColor: "var(--btn-primary-bg)",
                        color: "var(--btn-primary-text)",
                      }}
                    >
                      Kiểm tra lại
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
