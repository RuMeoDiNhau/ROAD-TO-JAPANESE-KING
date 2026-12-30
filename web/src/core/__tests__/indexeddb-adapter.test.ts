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
    expect(backup.schemaVersion).toBe(1);
    expect(backup.srsCards.length).toBe(2);
    expect(backup.reviewLogs.length).toBe(1);
    expect(backup.dailyActivity.length).toBe(1);

    await repo.resetAll();
    expect((await repo.getAllCards()).length).toBe(0);

    await repo.importBackup(backup);
    expect((await repo.getAllCards()).length).toBe(2);

    const removed = await repo.removeCards(["vocab-b10-01"]);
    expect(removed).toBe(1);
    const remaining = await repo.getAllCards();
    expect(remaining.length).toBe(1);
    expect(remaining[0].cardId).toBe("vocab-b10-02");
  });
});
