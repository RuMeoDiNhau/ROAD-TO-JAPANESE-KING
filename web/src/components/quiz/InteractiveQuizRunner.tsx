"use client";

import Link from "next/link";
import React, { useState } from "react";
import * as wanakana from "wanakana";
import { AlertTriangle, ArrowRight, Check, RotateCcw, X } from "lucide-react";
import type { ExerciseQuestion, ExerciseSection } from "@/core/types";
import { gradeFillBlankDetailed, gradeWordOrder } from "@/core/quiz-grader";
import { playCompleteSfx, playCorrectSfx } from "@/core/sound-fx";
import { getProgressRepository } from "@/core/storage/indexeddb-adapter";
import { MarkdownLessonView } from "@/components/study/MarkdownLessonView";
import { useStudyPreferences } from "@/state/study-preferences";

interface InteractiveQuizRunnerProps {
  lessonId: number;
  sections: ExerciseSection[];
}

export function InteractiveQuizRunner({
  lessonId,
  sections,
}: InteractiveQuizRunnerProps) {
  const prefs = useStudyPreferences();
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    sections[0]?.id ?? ""
  );
  const [fillInputs, setFillInputs] = useState<Record<string, string[]>>({});
  const [mcqSelected, setMcqSelected] = useState<Record<string, string>>({});
  const [wordBankSelected, setWordBankSelected] = useState<Record<string, number[]>>({});
  const [selfRevealed, setSelfRevealed] = useState<Record<string, boolean>>({});
  const [selfResult, setSelfResult] = useState<Record<string, boolean>>({});
  const [nearMissOverrides, setNearMissOverrides] = useState<Record<string, boolean>>({});
  const [checkedSections, setCheckedSections] = useState<Record<string, boolean>>({});
  const [autoKana, setAutoKana] = useState(true);

  const section = sections.find((s) => s.id === selectedSectionId) ?? sections[0];
  if (!section) {
    return (
      <div
        className="rounded-xl p-6 text-[14px]"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
          color: "var(--text-secondary)",
        }}
      >
        Bài học này chưa có bộ bài tập tương tác riêng. Bạn có thể ôn tập qua Từ vựng SRS hoặc phòng Chia thể.
      </div>
    );
  }

  const isChecked = !!checkedSections[section.id];

  function handleFillChange(qId: string, blankIdx: number, raw: string, blankCount: number) {
    const val = autoKana ? wanakana.toKana(raw, { IMEMode: true }) : raw;
    setFillInputs((prev) => {
      const arr = [...(prev[qId] ?? Array(blankCount).fill(""))];
      arr[blankIdx] = val;
      return { ...prev, [qId]: arr };
    });
  }

  function handleInsertEmpty(qId: string, blankIdx: number, blankCount: number) {
    setFillInputs((prev) => {
      const arr = [...(prev[qId] ?? Array(blankCount).fill(""))];
      arr[blankIdx] = "∅";
      return { ...prev, [qId]: arr };
    });
  }

  function toggleWordToken(qId: string, tokenIdx: number) {
    if (isChecked) return;
    setWordBankSelected((prev) => {
      const cur = prev[qId] ?? [];
      if (cur.includes(tokenIdx)) {
        return { ...prev, [qId]: cur.filter((i) => i !== tokenIdx) };
      }
      return { ...prev, [qId]: [...cur, tokenIdx] };
    });
  }

  function evaluateQuestionDetailed(q: ExerciseQuestion): {
    isCorrect: boolean;
    nearMiss: boolean;
  } {
    if (nearMissOverrides[q.id]) {
      return { isCorrect: true, nearMiss: false };
    }
    if (q.kind === "multiple_choice") {
      return {
        isCorrect: (mcqSelected[q.id] ?? "").toUpperCase() === q.answer.toUpperCase(),
        nearMiss: false,
      };
    }
    if (q.kind === "fill_blank") {
      const expectedList = q.answers ?? [q.answer];
      const userList = fillInputs[q.id] ?? Array(expectedList.length).fill("");
      const details = expectedList.map((exp, idx) =>
        gradeFillBlankDetailed(userList[idx] ?? "", exp)
      );
      const isCorrect = details.every((d) => d.isCorrect);
      const nearMiss = !isCorrect && details.every((d) => d.isCorrect || d.nearMiss);
      return { isCorrect, nearMiss };
    }
    if (q.kind === "word_order") {
      const idxs = wordBankSelected[q.id] ?? [];
      const chosen = idxs.map((i) => (q.tokens ?? [])[i] ?? "");
      return { isCorrect: gradeWordOrder(chosen, q.answer), nearMiss: false };
    }
    return { isCorrect: selfResult[q.id] === true, nearMiss: false };
  }

  function evaluateQuestion(q: ExerciseQuestion): boolean {
    return evaluateQuestionDetailed(q).isCorrect;
  }

  async function handleAcceptNearMiss(qId: string) {
    setNearMissOverrides((prev) => ({ ...prev, [qId]: true }));
    await getProgressRepository().resolveMistake(qId);
    playCorrectSfx(prefs.soundFxEnabled);
  }

  async function handleSubmitSection() {
    setCheckedSections((prev) => ({ ...prev, [section.id]: true }));
    let score = 0;
    const wrongIds: string[] = [];
    for (const q of section.questions) {
      if (evaluateQuestion(q)) {
        score += 1;
      } else {
        wrongIds.push(q.id);
      }
    }
    await getProgressRepository().saveQuizAttempt({
      lessonId,
      sectionId: section.id,
      score,
      total: section.questions.length,
      wrongQuestionIds: wrongIds,
      completedAt: new Date().toISOString(),
    });
    playCompleteSfx(prefs.soundFxEnabled);
  }

  function handleResetSection() {
    setCheckedSections((prev) => ({ ...prev, [section.id]: false }));
    const nextFill = { ...fillInputs };
    const nextMcq = { ...mcqSelected };
    const nextWb = { ...wordBankSelected };
    const nextRev = { ...selfRevealed };
    const nextRes = { ...selfResult };
    const nextOv = { ...nearMissOverrides };
    for (const q of section.questions) {
      delete nextFill[q.id];
      delete nextMcq[q.id];
      delete nextWb[q.id];
      delete nextRev[q.id];
      delete nextRes[q.id];
      delete nextOv[q.id];
    }
    setFillInputs(nextFill);
    setMcqSelected(nextMcq);
    setWordBankSelected(nextWb);
    setSelfRevealed(nextRev);
    setSelfResult(nextRes);
    setNearMissOverrides(nextOv);
  }

  const scoreNow = isChecked
    ? section.questions.filter((q) => evaluateQuestion(q)).length
    : 0;
  const wrongCountNow = isChecked ? section.questions.length - scoreNow : 0;

  return (
    <div className="space-y-5">
      {/* Section Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {sections.map((sec) => {
            const active = sec.id === section.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSectionId(sec.id)}
                className="h-8 cursor-pointer rounded-lg px-3 text-[13px] transition-colors duration-150"
                style={{
                  backgroundColor: active ? "var(--bg-raised)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                  border: active
                    ? "1px solid var(--border-strong)"
                    : "1px solid var(--border-hairline)",
                }}
              >
                Phần {sec.sectionNum}
              </button>
            );
          })}
        </div>

        {section.kind === "fill_blank" && (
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
        )}
      </div>

      {/* Section Header */}
      <div
        className="rounded-xl p-5"
        style={{
          backgroundColor: "var(--bg-card)",
          border: "1px solid var(--border-hairline)",
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[16px] font-medium">
            Phần {section.sectionNum}: {section.title}
          </h3>
          {isChecked && (
            <span
              className="font-mono-num text-[14px] font-medium"
              style={{
                color:
                  scoreNow === section.questions.length
                    ? "var(--positive)"
                    : "var(--accent)",
              }}
            >
              Kết quả: {scoreNow}/{section.questions.length}
            </span>
          )}
        </div>
        {section.instruction && (
          <p className="mt-1.5 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {section.instruction}
          </p>
        )}
      </div>

      {/* Question List */}
      <div className="space-y-3">
        {section.questions.map((q) => {
          const evalDetail = isChecked ? evaluateQuestionDetailed(q) : null;
          const correct = evalDetail ? evalDetail.isCorrect : null;
          const nearMiss = evalDetail ? evalDetail.nearMiss : false;

          return (
            <div
              key={q.id}
              className="rounded-xl p-5"
              style={{
                backgroundColor: "var(--bg-card)",
                border:
                  correct === true
                    ? "1px solid var(--positive)"
                    : nearMiss
                    ? "1px solid #d97706"
                    : correct === false
                    ? "1px solid var(--negative)"
                    : "1px solid var(--border-hairline)",
              }}
            >
              {/* FILL IN THE BLANK */}
              {q.kind === "fill_blank" && (
                <div className="space-y-3">
                  <div className="font-jp flex flex-wrap items-center gap-1.5 text-[15px] leading-relaxed">
                    <span
                      className="font-mono-num mr-1 text-[12px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {q.num}.
                    </span>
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
                                disabled={isChecked}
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
                              {!isChecked && (
                                <button
                                  type="button"
                                  title="Chèn ký hiệu ∅ (không cần trợ từ)"
                                  onClick={() => handleInsertEmpty(q.id, idx, blankCount)}
                                  className="font-mono-num h-7 cursor-pointer rounded px-1.5 text-[12px]"
                                  style={{
                                    backgroundColor: "var(--bg-page)",
                                    color: "var(--text-muted)",
                                    border: "1px solid var(--border-hairline)",
                                  }}
                                >
                                  ∅
                                </button>
                              )}
                            </span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* MULTIPLE CHOICE */}
              {q.kind === "multiple_choice" && (
                <div className="space-y-3">
                  <div className="font-jp text-[15px]">
                    <span
                      className="font-mono-num mr-2 text-[12px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Câu {q.num}
                    </span>
                    {q.prompt}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(q.options ?? []).map((opt) => {
                      const chosen = mcqSelected[q.id] === opt.key;
                      const isRightOpt = isChecked && opt.key === q.answer;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={isChecked}
                          onClick={() =>
                            setMcqSelected((prev) => ({ ...prev, [q.id]: opt.key }))
                          }
                          className="font-jp flex cursor-pointer items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-[14px] transition-colors duration-150 disabled:cursor-default"
                          style={{
                            backgroundColor: isRightOpt
                              ? "var(--positive-soft)"
                              : chosen
                              ? "var(--bg-raised)"
                              : "transparent",
                            border: isRightOpt
                              ? "1px solid var(--positive)"
                              : chosen
                              ? "1px solid var(--accent)"
                              : "1px solid var(--border-hairline)",
                            color: "var(--text-primary)",
                          }}
                        >
                          <span
                            className="font-mono-num flex h-5 w-5 shrink-0 items-center justify-center rounded text-[12px]"
                            style={{
                              backgroundColor: "var(--bg-page)",
                              color: "var(--text-secondary)",
                              border: "1px solid var(--border-hairline)",
                            }}
                          >
                            {opt.key}
                          </span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* WORD ORDER (WORD BANK) */}
              {q.kind === "word_order" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[13px]" style={{ color: "var(--text-muted)" }}>
                    <span className="font-mono-num">Câu {q.num}</span>
                    {!isChecked && (wordBankSelected[q.id]?.length ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setWordBankSelected((prev) => ({ ...prev, [q.id]: [] }))
                        }
                        className="cursor-pointer text-[12px] underline"
                      >
                        Xếp lại
                      </button>
                    )}
                  </div>

                  {/* Answer tray */}
                  <div
                    className="flex min-h-11 flex-wrap items-center gap-2 rounded-lg px-3 py-2"
                    style={{
                      backgroundColor: "var(--bg-page)",
                      border: "1px dashed var(--border-strong)",
                    }}
                  >
                    {(wordBankSelected[q.id] ?? []).length === 0 ? (
                      <span className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                        Nhấn các mảnh bên dưới theo đúng thứ tự
                      </span>
                    ) : (
                      (wordBankSelected[q.id] ?? []).map((tIdx) => (
                        <button
                          key={tIdx}
                          type="button"
                          disabled={isChecked}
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
                      ))
                    )}
                  </div>

                  {/* Token bank */}
                  <div className="flex flex-wrap gap-2">
                    {(q.tokens ?? []).map((tok, tIdx) => {
                      const used = (wordBankSelected[q.id] ?? []).includes(tIdx);
                      return (
                        <button
                          key={tIdx}
                          type="button"
                          disabled={isChecked || used}
                          onClick={() => toggleWordToken(q.id, tIdx)}
                          className="font-jp cursor-pointer rounded-md px-3 py-1.5 text-[14px] transition-opacity duration-150 disabled:cursor-default disabled:opacity-35"
                          style={{
                            backgroundColor: "var(--bg-raised)",
                            color: "var(--text-primary)",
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

              {/* SELF CHECK (Translation / Rewrite / Reading) */}
              {q.kind === "self_check" && (
                <div className="space-y-3">
                  {q.isMarkdownBlock ? (
                    <MarkdownLessonView markdown={q.prompt} />
                  ) : (
                    <div className="font-jp text-[15px]">
                      <span
                        className="font-mono-num mr-2 text-[12px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {q.num}.
                      </span>
                      {q.prompt}
                    </div>
                  )}

                  {!q.isMarkdownBlock && (
                    <input
                      type="text"
                      placeholder="Gõ câu trả lời của bạn trước khi mở đáp án"
                      className="font-jp h-9 w-full rounded-lg px-3 text-[14px]"
                      style={{
                        backgroundColor: "var(--bg-page)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelfRevealed((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                      }
                      className="h-8 cursor-pointer rounded-lg px-3 text-[13px]"
                      style={{
                        backgroundColor: "var(--bg-raised)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    >
                      {selfRevealed[q.id] ? "Ẩn đáp án" : "Xem đáp án"}
                    </button>

                    {selfRevealed[q.id] && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setSelfResult((prev) => ({ ...prev, [q.id]: true }))
                          }
                          className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-3 text-[13px]"
                          style={{
                            backgroundColor:
                              selfResult[q.id] === true
                                ? "var(--positive-soft)"
                                : "transparent",
                            color: "var(--positive)",
                            border: "1px solid var(--positive)",
                          }}
                        >
                          <Check size={14} strokeWidth={1.5} />
                          <span>Đúng</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelfResult((prev) => ({ ...prev, [q.id]: false }))
                          }
                          className="flex h-8 cursor-pointer items-center gap-1 rounded-lg px-3 text-[13px]"
                          style={{
                            backgroundColor:
                              selfResult[q.id] === false
                                ? "var(--negative-soft)"
                                : "transparent",
                            color: "var(--negative)",
                            border: "1px solid var(--negative)",
                          }}
                        >
                          <X size={14} strokeWidth={1.5} />
                          <span>Cần xem lại</span>
                        </button>
                      </>
                    )}
                  </div>

                  {selfRevealed[q.id] && (
                    <div
                      className="rounded-lg p-3.5 text-[14px]"
                      style={{
                        backgroundColor: "var(--bg-raised)",
                        border: "1px solid var(--border-hairline)",
                      }}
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

              {/* Answer & explanation feedback after submission */}
              {isChecked && q.kind !== "self_check" && (
                <div
                  className="mt-3 rounded-lg px-3.5 py-2.5 text-[13px]"
                  style={{
                    backgroundColor: correct
                      ? "var(--positive-soft)"
                      : nearMiss
                      ? "rgba(217, 119, 6, 0.12)"
                      : "var(--negative-soft)",
                    color: "var(--text-primary)",
                  }}
                >
                  {nearMiss && (
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 font-medium"
                        style={{ color: "#b45309" }}
                      >
                        <AlertTriangle size={14} strokeWidth={1.5} />
                        Gần đúng (sai 1 ký tự) — bạn tự quyết định:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAcceptNearMiss(q.id)}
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
                  <div className="font-jp font-medium">
                    Đáp án đúng: {q.answer}
                  </div>
                  {q.explanation && (
                    <div className="mt-1" style={{ color: "var(--text-secondary)" }}>
                      {q.explanation}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Section Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        {!isChecked ? (
          <button
            type="button"
            onClick={handleSubmitSection}
            className="h-10 cursor-pointer rounded-lg px-5 text-[14px] font-medium transition-opacity duration-150 hover:opacity-90 active:scale-[0.99]"
            style={{
              backgroundColor: "var(--btn-primary-bg)",
              color: "var(--btn-primary-text)",
            }}
          >
            Chấm điểm Phần {section.sectionNum}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleResetSection}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-[14px] font-medium"
              style={{
                backgroundColor: "var(--bg-raised)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-strong)",
              }}
            >
              <RotateCcw size={15} strokeWidth={1.5} />
              <span>Làm lại Phần {section.sectionNum}</span>
            </button>
            {wrongCountNow > 0 && (
              <Link
                href="/mistakes"
                className="flex h-10 items-center gap-1.5 rounded-lg px-4 text-[14px] font-medium"
                style={{
                  backgroundColor: "var(--negative-soft)",
                  color: "var(--negative)",
                  border: "1px solid var(--border-hairline)",
                }}
              >
                <span>Ôn lại {wrongCountNow} câu vừa sai</span>
                <ArrowRight size={14} strokeWidth={1.5} />
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
