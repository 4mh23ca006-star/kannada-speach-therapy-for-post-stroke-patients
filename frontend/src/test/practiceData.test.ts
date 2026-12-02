import { describe, expect, it } from "vitest";
import {
  getPracticeStreak,
  hasAccuracyResult,
  isPracticeEvent,
  parsePracticeDate,
} from "@/lib/practiceData";

describe("practice data helpers", () => {
  it("interprets legacy SQLite timestamps as UTC", () => {
    expect(parsePracticeDate("2026-11-28 07:30:00").toISOString()).toBe(
      "2026-11-28T07:30:00.000Z"
    );
  });

  it("keeps a streak alive through an unpracticed current day", () => {
    const today = new Date(2026, 10, 28, 12);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const twoDaysAgo = new Date(today);
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

    expect(
      getPracticeStreak([yesterday.toISOString(), twoDaysAgo.toISOString()], today)
    ).toBe(2);
  });

  it("does not treat completion-only exercises as accuracy scores", () => {
    expect(
      hasAccuracyResult({
        category: "breathing",
        accuracy_score: 100,
        is_correct: true,
      })
    ).toBe(false);
    expect(
      hasAccuracyResult({
        category: "words",
        accuracy_score: 80,
        is_correct: true,
      })
    ).toBe(true);
  });

  it("does not count a picture selection as a practice event", () => {
    expect(isPracticeEvent({ category: "picture_selection" })).toBe(false);
    expect(isPracticeEvent({ category: "picture_naming" })).toBe(true);
  });
});
