import { describe, expect, it, beforeEach, afterEach } from "vitest";
import * as progress from "@game/progress.js";

const KEY = "taptypist_progress_v1";

describe("progress", () => {
  let store;

  beforeEach(() => {
    store = {};
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v);
      },
      removeItem: (k) => {
        delete store[k];
      },
    };
  });

  afterEach(() => {
    store = {};
  });

  it("по умолчанию нули и кампания не завершена", () => {
    expect(progress.getBestScore()).toBe(0);
    expect(progress.getBestCampaignLevel()).toBe(0);
    expect(progress.getBestEndlessWave()).toBe(0);
    expect(progress.hasUnlockedEndless()).toBe(false);
  });

  it("recordBestScore только увеличивает", () => {
    progress.recordBestScore(50);
    expect(progress.getBestScore()).toBe(50);
    progress.recordBestScore(30);
    expect(progress.getBestScore()).toBe(50);
    progress.recordBestScore(51.2);
    expect(progress.getBestScore()).toBe(51);
  });

  it("recordPeaksFromCurrentGame: кампания 1–18", () => {
    progress.recordPeaksFromCurrentGame(5);
    expect(progress.getBestCampaignLevel()).toBe(5);
    progress.recordPeaksFromCurrentGame(3);
    expect(progress.getBestCampaignLevel()).toBe(5);
    progress.recordPeaksFromCurrentGame(18);
    expect(progress.getBestCampaignLevel()).toBe(18);
  });

  it("recordPeaksFromCurrentGame: бесконечная волна", () => {
    progress.recordPeaksFromCurrentGame(20);
    expect(progress.getBestEndlessWave()).toBe(2);
    progress.recordPeaksFromCurrentGame(19);
    expect(progress.getBestEndlessWave()).toBe(2);
    progress.recordPeaksFromCurrentGame(25);
    expect(progress.getBestEndlessWave()).toBe(7);
  });

  it("recordPeaksFromCurrentGame: 0 и отрицательные игнорируются", () => {
    progress.recordPeaksFromCurrentGame(0);
    progress.recordPeaksFromCurrentGame(-5);
    expect(progress.getBestCampaignLevel()).toBe(0);
  });

  it("битый JSON даёт дефолты", () => {
    localStorage.setItem(KEY, "{not json");
    expect(progress.getBestScore()).toBe(0);
  });

  it("bestCampaignLevel clamp до 18 из хранилища", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        bestScore: 0,
        campaignComplete: false,
        bestCampaignLevel: 999,
        bestEndlessWave: 0,
      }),
    );
    expect(progress.getBestCampaignLevel()).toBe(18);
  });

  it("recordCampaignComplete и ensureCampaignPeakAfterUnlock", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        bestScore: 0,
        campaignComplete: true,
        bestCampaignLevel: 0,
        bestEndlessWave: 0,
      }),
    );
    progress.ensureCampaignPeakAfterUnlock();
    expect(progress.getBestCampaignLevel()).toBe(18);
  });

  it("recordCampaignComplete открывает бесконечный режим", () => {
    progress.recordCampaignComplete();
    expect(progress.hasUnlockedEndless()).toBe(true);
    expect(progress.getBestCampaignLevel()).toBe(18);
  });

  it("старые рекорды не мешают новым и остаются в хранилище", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ bestScore: 25000, campaignComplete: true, bestCampaignLevel: 18, bestEndlessWave: 90 }),
    );
    expect(progress.getBestScore()).toBe(0);
    expect(progress.getBestEndlessWave()).toBe(0);
    expect(progress.getBestCampaignLevel()).toBe(18);
    expect(progress.hasUnlockedEndless()).toBe(true);

    progress.ensureCampaignPeakAfterUnlock();
    progress.recordBestScore(400);
    progress.recordPeaksFromCurrentGame(21);
    progress.recordCampaignComplete();
    progress.clearRun();
    expect(progress.getBestScore()).toBe(400);
    expect(progress.getBestEndlessWave()).toBe(3);
    const stored = JSON.parse(localStorage.getItem(KEY));
    expect(stored.bestScore).toBe(25000);
    expect(stored.bestEndlessWave).toBe(90);
  });

  it("clearRun удаляет поле run", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        bestScore: 1,
        campaignComplete: false,
        bestCampaignLevel: 0,
        bestEndlessWave: 0,
        run: { x: 1 },
      }),
    );
    progress.clearRun();
    const p = JSON.parse(localStorage.getItem(KEY));
    expect(p.run).toBeUndefined();
    expect(p.bestScore).toBe(1);
  });
});
