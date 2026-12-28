import { describe, expect, it } from "vitest";
import { READING_BASE_SEC } from "@game/config.js";
import {
  TOTAL_LEVELS,
  estimateTypingSec,
  scoreForLevel,
  streakMultiplier,
  timeFactor,
  timeForLevel,
} from "@game/game-rules.js";
import { getEndlessPool } from "@game/sentences.js";

describe("game-rules", () => {
  it("TOTAL_LEVELS совпадает с задокументированной кампанией", () => {
    expect(TOTAL_LEVELS).toBe(18);
  });

  it("оценка набора считает нажатия, а не буквы", () => {
    expect(estimateTypingSec("", "en")).toBe(0);
    expect(estimateTypingSec("a", "en")).toBeCloseTo(0.8 + 0.85);
    expect(estimateTypingSec("c", "en")).toBeCloseTo(0.8 + 2 * 0.22 + 0.85);
    // «ab» на одной клавише: перед второй буквой нужно дождаться фиксации первой
    expect(estimateTypingSec("ab", "en")).toBeCloseTo(0.8 + 0.85 + 0.22 + 0.85);
    expect(estimateTypingSec("ad", "en")).toBeCloseTo(0.8 + 0.8 + 0.85);
  });

  it("оценка зависит от раскладки языка", () => {
    // точка есть на обеих раскладках, «ы» — четвёртая на своей клавише
    expect(estimateTypingSec(".", "ru")).toBe(estimateTypingSec(".", "en"));
    expect(estimateTypingSec("ы", "ru")).toBeGreaterThan(estimateTypingSec("ш", "ru"));
  });

  it("запас времени строго тает всю кампанию и дальше по волнам", () => {
    const phrase = "old phone new game";
    for (let level = 1; level < TOTAL_LEVELS + 20; level++) {
      expect(timeFactor(level + 1)).toBeLessThan(timeFactor(level));
      expect(timeForLevel(level + 1, phrase, "en")).toBeLessThan(timeForLevel(level, phrase, "en"));
    }
  });

  it("средний игрок укладывается в кампанию, но не в поздние волны", () => {
    for (const phrase of getEndlessPool("ru")) {
      const par = estimateTypingSec(phrase, "ru");
      expect(timeForLevel(TOTAL_LEVELS, phrase, "ru")).toBeGreaterThan(par);
      expect(timeForLevel(TOTAL_LEVELS + 40, phrase, "ru")).toBeLessThan(par);
    }
  });

  it("очки не зависят от длины фразы при том же темпе", () => {
    for (const tempo of [0.7, 1, 1.5, 3]) {
      const points = ["hi", "old phone new game", "small screen large memories"].map((phrase) => {
        const par = READING_BASE_SEC + estimateTypingSec(phrase, "en");
        return scoreForLevel({ phrase, lang: "en", elapsedSec: par / tempo, streak: 0 }).total;
      });
      expect(new Set(points).size).toBe(1);
    }
  });

  it("быстрее — больше очков, но не бесконечно", () => {
    const at = (elapsedSec) => scoreForLevel({ phrase: "call me", lang: "en", elapsedSec, streak: 0 }).speed;
    expect(at(8)).toBeGreaterThan(at(16));
    expect(at(0)).toBe(200);
    expect(at(1)).toBe(200);
  });

  it("множитель серии: от ×1 по 0,2 до ×2", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 50].map(streakMultiplier)).toEqual([1, 1.2, 1.4, 1.6, 1.8, 2, 2, 2]);
    const result = { phrase: "call me", lang: "en", elapsedSec: 9 };
    const plain = scoreForLevel({ ...result, streak: 0 });
    expect(scoreForLevel({ ...result, streak: 5 }).total).toBe(plain.total * 2);
    expect(plain.total).toBe(plain.base + plain.speed);
  });
});
