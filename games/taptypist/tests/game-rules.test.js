import { describe, expect, it } from "vitest";
import { POINTS_PER_REMAINING_SEC } from "@game/config.js";
import { TOTAL_LEVELS, timeForLevel, pointsForLevelComplete } from "@game/game-rules.js";

describe("game-rules", () => {
  it("TOTAL_LEVELS совпадает с задокументированной кампанией", () => {
    expect(TOTAL_LEVELS).toBe(18);
  });

  it("timeForLevel: длина фразы и индекс уровня влияют на время", () => {
    const short = timeForLevel(1, "hi");
    const long = timeForLevel(1, "a".repeat(20));
    expect(long).toBeGreaterThan(short);
    const early = timeForLevel(1, "test");
    const late = timeForLevel(18, "test");
    expect(late).toBeLessThanOrEqual(early);
  });

  it("timeForLevel: пустая строка даёт только базу", () => {
    expect(timeForLevel(10, "")).toBe(16);
  });

  it("timeForLevel: perChar не ниже 4.2 на высоких уровнях", () => {
    const t = timeForLevel(100, "x");
    expect(t).toBe(Math.ceil(16 + 1 * 4.2));
  });

  it("pointsForLevelComplete: бонус за оставшееся время", () => {
    expect(pointsForLevelComplete(0)).toBe(100);
    expect(pointsForLevelComplete(5.9)).toBe(100 + 5 * POINTS_PER_REMAINING_SEC);
    expect(pointsForLevelComplete(-1)).toBe(100 - POINTS_PER_REMAINING_SEC);
  });
});
