import { describe, expect, it } from "vitest";
import {
  campaignSentence,
  getCampaignPool,
  getCampaignStory,
  getEndlessPool,
  randomEndlessSentence,
  getEndlessLcdEffect,
  getEndlessLevelAmbience,
} from "@game/sentences.js";
import { charAllowed } from "@game/keypad-layout.js";
import { TOTAL_LEVELS, estimateTypingSec } from "@game/game-rules.js";

describe("sentences", () => {
  it("campaignSentence: в забеге фразы не повторяются", () => {
    for (const lang of ["en", "ru"]) {
      for (let run = 0; run < 50; run++) {
        const used = new Set();
        for (let level = 1; level <= TOTAL_LEVELS; level++) campaignSentence(lang, level, used);
        expect(used.size).toBe(TOTAL_LEVELS);
      }
    }
  });

  it("длина фраз растёт плавно, без случайных скачков", () => {
    for (const lang of ["en", "ru"]) {
      for (let run = 0; run < 200; run++) {
        const used = new Set();
        const typing = [];
        for (let level = 1; level <= TOTAL_LEVELS; level++) {
          typing.push(estimateTypingSec(campaignSentence(lang, level, used), lang));
        }
        let longest = typing[0];
        typing.forEach((sec, i) => {
          expect(sec - longest, `${lang}, уровень ${i + 1}`).toBeLessThan(9);
          longest = Math.max(longest, sec);
        });
        // середина длиннее начала, конец длиннее середины
        expect(Math.min(...typing.slice(6, 9))).toBeGreaterThan(Math.max(...typing.slice(0, 5)));
        expect(Math.min(...typing.slice(15))).toBeGreaterThan(Math.max(...typing.slice(0, 9)));
      }
    }
  });

  it("каждая обычная фраза кампании может выпасть", () => {
    for (const lang of ["en", "ru"]) {
      const seen = new Set();
      for (let run = 0; run < 500; run++) {
        const used = new Set();
        for (let level = 1; level <= TOTAL_LEVELS; level++) seen.add(campaignSentence(lang, level, used));
      }
      expect(getCampaignPool(lang).filter((p) => !seen.has(p))).toEqual([]);
    }
  });

  it("сюжет кампании: слово и ответ подряд, с эффектами экрана", () => {
    for (const lang of ["en", "ru"]) {
      const story = getCampaignStory(lang);
      expect(campaignSentence(lang, 14)).toBe(story[14]);
      expect(getEndlessLcdEffect(story[14])).toBe("blue");
      expect(getEndlessLcdEffect(story[15])).toBe("blue");
      expect(getEndlessLcdEffect(story[17])).toBe("signal");
      expect(getEndlessLcdEffect(story[18])).toBe("moon");
      for (const phrase of Object.values(story)) expect(getEndlessPool(lang)).toContain(phrase);
    }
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
      for (const phrase of getCampaignPool(lang)) {
        for (const ch of phrase) {
          expect(charAllowed(ch, lang), `${lang} «${phrase}» символ «${ch}»`).toBe(true);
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
