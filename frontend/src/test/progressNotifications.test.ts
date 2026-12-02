import { describe, expect, it } from "vitest";
import { buildProgressNudge, type ProgressAttempt } from "@/lib/progressNotifications";

function attempts(category: string, results: boolean[]): ProgressAttempt[] {
  return results.map((is_correct) => ({
    category,
    accuracy_score: is_correct ? 100 : 0,
    is_correct,
  }));
}

describe("progress notifications", () => {
  it("recommends a category based on that patient's lower-scoring practice", () => {
    const nudge = buildProgressNudge(attempts("vowels", [false, true, true]), [], false);

    expect(nudge.title).toBe("Vowels practice tip");
    expect(nudge.body).toContain("67% correct in 3 Vowels attempts");
  });

  it("recognizes accuracy improvement against the previous week", () => {
    const nudge = buildProgressNudge(
      attempts("words", [true, true, true]),
      attempts("words", [true, true, false]),
      false
    );

    expect(nudge.title).toBe("Your accuracy is improving!");
    expect(nudge.body).toContain("up 33 points from last week");
  });

  it("does not describe completion-only activities as scored progress", () => {
    const nudge = buildProgressNudge(
      [
        { category: "breathing", accuracy_score: null, is_correct: null },
        { category: "oral_motor", accuracy_score: null, is_correct: null },
      ],
      [],
      false
    );

    expect(nudge.title).toBe("Practice recorded");
    expect(nudge.body).toContain("2 practice activities");
    expect(nudge.body).toContain("do not receive an accuracy score");
  });
});
