import { describe, expect, it } from "vitest";
import {
  getPool,
  getEndlessPool,
  randomSentence,
  randomEndlessSentence,
  levelDifficulty,
  getEndlessLcdEffect,
  getEndlessLevelAmbience,
} from "@game/sentences.js";
import { charAllowed } from "@game/keypad-layout.js";

describe("sentences", () => {
  it("getPool: clamp сложности 0–4", () => {
    expect(getPool("en", -99)).toEqual(getPool("en", 0));
    expect(getPool("en", 99)).toEqual(getPool("en", 4));
    expect(getPool("ru", 2).length).toBeGreaterThan(0);
  });

  it("levelDifficulty по номеру уровня HUD", () => {
    expect(levelDifficulty(1)).toBe(0);
    expect(levelDifficulty(2)).toBe(0);
    expect(levelDifficulty(3)).toBe(1);
    expect(levelDifficulty(5)).toBe(1);
    expect(levelDifficulty(6)).toBe(2);
    expect(levelDifficulty(9)).toBe(2);
    expect(levelDifficulty(10)).toBe(3);
    expect(levelDifficulty(13)).toBe(3);
    expect(levelDifficulty(14)).toBe(4);
    expect(levelDifficulty(999)).toBe(4);
  });

  it("randomSentence без Set возвращает строку из пула", () => {
    for (let i = 0; i < 30; i++) {
      const s = randomSentence("en", 2);
      expect(getPool("en", 2)).toContain(s);
    }
  });

  it("randomSentence с Set не повторяет, пока не исчерпан пул", () => {
    const pool = getPool("en", 0);
    const used = new Set();
    const picks = [];
    for (let i = 0; i < pool.length * 2; i++) {
      picks.push(randomSentence("en", 0, used));
    }
    const firstBlock = picks.slice(0, pool.length);
    expect(new Set(firstBlock).size).toBe(pool.length);
  });

  it("randomEndlessSentence с Set: после исчерпания пула — новый цикл", () => {
    const pool = getEndlessPool("ru");
    const used = new Set();
    const firstPass = [];
    for (let i = 0; i < pool.length; i++) {
      firstPass.push(randomEndlessSentence("ru", used));
    }
    expect(new Set(firstPass).size).toBe(pool.length);
    expect(used.size).toBe(pool.length);
    const afterWrap = randomEndlessSentence("ru", used);
    expect(pool).toContain(afterWrap);
    expect(used.size).toBeGreaterThanOrEqual(1);
  });

  it("getEndlessLcdEffect: известные фразы и отсутствие эффекта", () => {
    expect(getEndlessLcdEffect("one bar of signal, one hope")).toBe("signal");
    expect(getEndlessLcdEffect("кот сел на клавиши, мешает")).toBe("cat");
    expect(getEndlessLcdEffect("если страшно, напиши синий")).toBe("blue");
    expect(getEndlessLcdEffect("if you are scared, say blue")).toBe("blue");
    expect(getEndlessLcdEffect("синий. я пишу синий")).toBe("blue");
    expect(getEndlessLcdEffect("ничего такого в пуле нет")).toBe(null);
    const kinds = new Set();
    for (const lang of ["en", "ru"]) {
      for (const phrase of getEndlessPool(lang)) {
        const fx = getEndlessLcdEffect(phrase);
        if (fx != null) {
          expect(["signal", "static", "cracked", "flicker", "rain", "moon", "cat", "blue"]).toContain(fx);
          kinds.add(fx);
        }
      }
    }
    for (const id of ["signal", "static", "cracked", "flicker", "rain", "moon", "cat", "blue"]) {
      expect(kinds.has(id), `в пуле должна быть хотя бы одна фраза с эффектом ${id}`).toBe(true);
    }
  });

  it("getEndlessLevelAmbience: примеры фраз и типы", () => {
    expect(getEndlessLevelAmbience("электрик говорит щиток щёлкает ночами пугает")).toBe("electric_click");
    expect(getEndlessLevelAmbience("дворник нашёл ключи у мусорки без брелка")).toBe("keys_jingle");
    expect(getEndlessLevelAmbience("соседка сверху вода капает снова в ванной")).toBe("water_drip");
    expect(getEndlessLevelAmbience("в регистратуре зубной очередь с самого утра")).toBe("crowd_murmur");
    expect(getEndlessLevelAmbience("ничего такого")).toBe(null);
  });

  it("все фразы кампании и endless допустимы для раскладки", () => {
    for (const lang of ["en", "ru"]) {
      for (let d = 0; d <= 4; d++) {
        for (const phrase of getPool(lang, d)) {
          for (const ch of phrase) {
            expect(charAllowed(ch, lang), `${lang} d=${d} «${phrase}» символ «${ch}»`).toBe(true);
          }
        }
      }
      for (const phrase of getEndlessPool(lang)) {
        for (const ch of phrase) {
          expect(charAllowed(ch, lang), `${lang} endless «${phrase}»`).toBe(true);
        }
      }
    }
  });
});
