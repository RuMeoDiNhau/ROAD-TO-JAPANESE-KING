import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { scheduleNextReview } from "../srs-engine";
import { IndexedDbProgressAdapter } from "../storage/indexeddb-adapter";

describe("IndexedDbProgressAdapter", () => {
  it("activates cards, saves FSRS review, exports and restores JSON backup cleanly", async () => {
    const repo = new IndexedDbProgressAdapter("MinnaMasterTestDB_1");
    await repo.resetAll();

    const now = new Date("2026-12-30T10:00:00.000Z");
    const added = await repo.activateCards(
      [
        { cardId: "vocab-b10-01", itemType: "vocab", lessonId: 10 },
        { cardId: "vocab-b10-02", itemType: "vocab", lessonId: 10 },
      ],
      now
    );
    expect(added).toBe(2);

    // Re-activating same cards is idempotent
    const addedAgain = await repo.activateCards(
      [{ cardId: "vocab-b10-01", itemType: "vocab", lessonId: 10 }],
      now
    );
    expect(addedAgain).toBe(0);

    const due = await repo.getDueCards(now);
    expect(due.length).toBe(2);

    const updated = scheduleNextReview(due[0], 3, now);
    await repo.saveReview(updated, {
      cardId: updated.cardId,
      rating: 3,
      mode: "flashcard",
      isCorrect: true,
      reviewedAt: now.toISOString(),
    });

    const backup = await repo.exportBackup();
    expect(backup.schemaVersion).toBe(2);
    expect(backup.srsCards.length).toBe(2);
    expect(backup.reviewLogs.length).toBe(1);
    expect(backup.dailyActivity.length).toBe(1);

    // Personal notes, flags & tags
    await repo.upsertNote({
      cardId: "vocab-b10-01",
      note: "Dễ nhầm với います",
      flagged: true,
      tags: ["hay-nham", "bai-10"],
      updatedAt: now.toISOString(),
    });
    expect((await repo.getAllNotes()).length).toBe(1);

    // Mistakes queue auto-populated from quizAttempts and cleared on resolve
    await repo.saveQuizAttempt({
      lessonId: 10,
      sectionId: "b10-sec1",
      score: 1,
      total: 2,
      wrongQuestionIds: ["b10-s1-q2"],
      completedAt: now.toISOString(),
    });
    expect((await repo.getMistakes()).map((m) => m.questionId)).toEqual(["b10-s1-q2"]);
    await repo.resolveMistake("b10-s1-q2");
    expect((await repo.getMistakes()).length).toBe(0);

    // Re-add mistake and test v2 backup/restore
    await repo.saveQuizAttempt({
      lessonId: 10,
      sectionId: "b10-sec1",
      score: 0,
      total: 1,
      wrongQuestionIds: ["b10-s1-q2"],
      completedAt: now.toISOString(),
    });
    const backupV2 = await repo.exportBackup();
    expect(backupV2.studyNotes.length).toBe(1);
    expect(backupV2.mistakeQueue.length).toBe(1);

    await repo.resetAll();
    expect((await repo.getAllCards()).length).toBe(0);
    expect((await repo.getAllNotes()).length).toBe(0);
    expect((await repo.getMistakes()).length).toBe(0);

    await repo.importBackup(backupV2);
    expect((await repo.getAllCards()).length).toBe(2);
    expect((await repo.getAllNotes()).length).toBe(1);
    expect((await repo.getMistakes()).length).toBe(1);

    // Backward-compatible v1 backup import seeds mistakeQueue automatically
    await repo.importBackup({
      schemaVersion: 1,
      exportedAt: now.toISOString(),
      srsCards: backupV2.srsCards,
      reviewLogs: backupV2.reviewLogs,
      quizAttempts: backupV2.quizAttempts,
      dailyActivity: backupV2.dailyActivity,
    });
    expect((await repo.getMistakes()).length).toBe(1);

    const removed = await repo.removeCards(["vocab-b10-01"]);
    expect(removed).toBe(1);
    const remaining = await repo.getAllCards();
    expect(remaining.length).toBe(1);
    expect(remaining[0].cardId).toBe("vocab-b10-02");
  });
});
