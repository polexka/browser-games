import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { createKeypadEngine, matchesTargetNext } from "@game/keypad-engine.js";

describe("keypad-engine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("мульти-tap: один цикл цифры и таймаут фиксируют символ", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("2");
    expect(eng.currentPendingChar()).toBe("a");
    vi.advanceTimersByTime(500);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith("a");
  });

  it("повтор той же цифры цикличит букву до таймаута", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("2");
    eng.onDigit("2");
    expect(eng.currentPendingChar()).toBe("b");
    vi.advanceTimersByTime(500);
    expect(onCommit).toHaveBeenCalledWith("b");
  });

  it("другая цифра сбрасывает предыдущую ввод", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("2");
    eng.onDigit("3");
    expect(onCommit).toHaveBeenCalledWith("a");
    vi.advanceTimersByTime(500);
    expect(onCommit).toHaveBeenCalledWith("d");
    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it("flushPending немедленно коммитит", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("7");
    eng.flushPending();
    expect(onCommit).toHaveBeenCalledWith("p");
    vi.advanceTimersByTime(500);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it("cancelPending не вызывает onCommit", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("5");
    eng.cancelPending();
    vi.advanceTimersByTime(500);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("destroy отменяет таймер", () => {
    const onCommit = vi.fn();
    const eng = createKeypadEngine("en", onCommit, { timeoutMs: 500 });
    eng.onDigit("4");
    eng.destroy();
    vi.advanceTimersByTime(500);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("matchesTargetNext", () => {
    expect(matchesTargetNext("hi", "", "h", "en")).toBe(true);
    expect(matchesTargetNext("hi", "h", "x", "en")).toBe(false);
    expect(matchesTargetNext("a b", "a", " ", "en")).toBe(true);
    expect(matchesTargetNext("done", "done", "x", "en")).toBe(false);
  });

  it("matchesTargetNext: для ru е и ё различаются", () => {
    expect(matchesTargetNext("мёд", "м", "ё", "ru")).toBe(true);
    expect(matchesTargetNext("мёд", "м", "е", "ru")).toBe(false);
    expect(matchesTargetNext("мед", "м", "е", "ru")).toBe(true);
    expect(matchesTargetNext("мед", "м", "ё", "ru")).toBe(false);
  });
});
