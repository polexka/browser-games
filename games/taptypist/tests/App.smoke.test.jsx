import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/preact";
import { App } from "../src/App.jsx";
import { scoreForLevel } from "@game/game-rules.js";
import { keyForChar } from "@game/keypad-layout.js";

const button = (re) => [...document.querySelectorAll("button")].find((b) => re.test(b.textContent.trim()));

function stubStorage(initial = {}) {
  const s = { ...initial };
  vi.stubGlobal("localStorage", {
    getItem: (k) => (k in s ? s[k] : null),
    setItem: (k, v) => {
      s[k] = String(v);
    },
    removeItem: (k) => {
      delete s[k];
    },
  });
}

describe("App", () => {
  beforeEach(() => {
    stubStorage();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("меню доступно сразу после первого рендера", () => {
    render(<App />);
    expect(button(/^Play$/).disabled).toBe(false);
  });

  it("язык: сохранённый выбор важнее языка браузера", () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("ru-RU");
    render(<App />);
    expect(button(/^Играть$/)).toBeTruthy();
    cleanup();
    stubStorage({ taptypist_lang: "en" });
    render(<App />);
    expect(button(/^Play$/)).toBeTruthy();
  });

  it("бесконечный режим виден только после кампании", () => {
    render(<App />);
    expect(button(/^Endless mode$/)).toBeUndefined();
    cleanup();
    stubStorage({ taptypist_progress_v1: JSON.stringify({ campaignComplete: true }) });
    render(<App />);
    expect(button(/^Endless mode$/)).toBeTruthy();
  });

  it("бонус +15 секунд можно взять 3 раза за забег", async () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(button(/^Play$/));
    const runOut = () => act(() => vi.advanceTimersByTimeAsync(200_000));
    for (const left of [3, 2, 1]) {
      await runOut();
      const bonus = button(/^\+15s/);
      expect(bonus.textContent).toContain(`${left}/3`);
      fireEvent.click(bonus);
      expect(document.getElementById("hud-time").textContent).toBe("15.0s");
    }
    await runOut();
    expect(document.getElementById("overlay-title")).toBeTruthy();
    expect(button(/^\+15s/)).toBeUndefined();
  });

  it("окно результата: кнопка в фокусе, P и цифры не действуют", async () => {
    vi.useFakeTimers();
    render(<App />);
    fireEvent.click(button(/^Play$/));
    await act(() => vi.advanceTimersByTimeAsync(200_000));
    expect(document.activeElement).toBe(button(/^\+15s/));
    fireEvent.keyDown(window, { code: "KeyP" });
    fireEvent.keyDown(window, { code: "Digit2" });
    expect(fireEvent.keyDown(document.activeElement, { code: "Enter" })).toBe(true);
    fireEvent.click(button(/^\+15s/));
    expect(document.querySelector(".lcd--paused")).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(parseFloat(document.getElementById("hud-time").textContent)).toBeLessThan(14);
  });

  describe("очки и серия", () => {
    const hud = (id) => document.getElementById(id).textContent;
    const digit = (d) => fireEvent.keyDown(window, { code: d === "#" ? "Enter" : `Digit${d}` });
    const typePhrase = () => {
      for (const ch of hud("lcd-target")) {
        const { digit: d, taps } = keyForChar(ch, "en");
        for (let i = 0; i < taps; i++) digit(d);
        digit("#");
      }
    };
    /** Неверная буква: первая буква клавиши, на которой нужной буквы нет. */
    const typeWrong = () => {
      digit(keyForChar(hud("lcd-target")[0], "en").digit === "2" ? "3" : "2");
      digit("#");
    };
    const next = () => fireEvent.click(button(/^Continue$/));
    const start = () => {
      vi.useFakeTimers();
      render(<App />);
      fireEvent.click(button(/^Play$/));
    };

    it("серия растёт, неверная буква её сбрасывает, новый забег начинает с ×1", () => {
      start();
      expect(hud("hud-streak")).toBe("×1");
      typePhrase();
      expect(hud("overlay-text")).toContain("streak ×1\n");
      next();
      expect(hud("hud-streak")).toBe("×1.2");
      typePhrase();
      expect(hud("overlay-text")).toContain("streak ×1.2");
      next();
      expect(hud("hud-streak")).toBe("×1.4");
      typeWrong();
      expect(hud("hud-streak")).toBe("×1");
      typePhrase();
      expect(hud("overlay-text")).toContain("streak ×1\n");
      next();
      expect(hud("hud-streak")).toBe("×1");
      typePhrase();
      next();
      expect(hud("hud-streak")).toBe("×1.2");
      fireEvent.click(document.querySelector('button[title="Menu"]'));
      fireEvent.click(button(/^Play$/));
      expect(hud("hud-streak")).toBe("×1");
      expect(hud("hud-score")).toBe("0");
    });

    it("бонусные секунды входят в потраченное время", async () => {
      start();
      const phrase = hud("lcd-target");
      const granted = parseFloat(hud("hud-time")) + 15;
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      fireEvent.click(button(/^\+15s/));
      await act(() => vi.advanceTimersByTimeAsync(5000));
      const left = parseFloat(hud("hud-time"));
      expect(left).toBeCloseTo(10, 0);
      typePhrase();
      const { speed } = scoreForLevel({ phrase, lang: "en", elapsedSec: granted - left, streak: 0 });
      expect(speed).toBeLessThan(100);
      expect(hud("overlay-text")).toContain(`speed ${speed},`);
    });
  });
});
