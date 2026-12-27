import { layoutForLang, normalizeChar } from "./keypad-layout.js";
import { MULTITAP_TIMEOUT_MS } from "./config.js";

/**
 * Мульти-tap: накопление символа по одной цифре, фиксация по таймауту или другой цифре.
 */
export function createKeypadEngine(lang, onCommit, options = {}) {
  const timeoutMs = options.timeoutMs ?? MULTITAP_TIMEOUT_MS;
  const layout = layoutForLang(lang);

  let pendingDigit = null;
  let tapIndex = 0;
  let timer = null;

  function clearTimer() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  }

  function scheduleCommit() {
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      flushPending();
    }, timeoutMs);
  }

  function currentPendingChar() {
    if (!pendingDigit) return null;
    const seq = layout[pendingDigit];
    if (!seq) return null;
    const ch = seq[tapIndex % seq.length];
    return ch;
  }

  function flushPending() {
    const ch = currentPendingChar();
    pendingDigit = null;
    tapIndex = 0;
    clearTimer();
    if (ch != null) onCommit(ch);
  }

  /** Цифра '2'-'9', '0', '1'; '*' — сброс цикла без ввода; на практике обрабатывается снаружи */
  function onDigit(digit) {
    if (digit === pendingDigit) {
      tapIndex += 1;
      scheduleCommit();
      return { mode: "cycle", preview: currentPendingChar() };
    }
    if (pendingDigit != null) flushPending();
    else clearTimer();
    pendingDigit = digit;
    tapIndex = 0;
    scheduleCommit();
    return { mode: "new", preview: currentPendingChar() };
  }

  function cancelPending() {
    pendingDigit = null;
    tapIndex = 0;
    clearTimer();
  }

  function destroy() {
    cancelPending();
  }

  return { onDigit, flushPending, cancelPending, currentPendingChar, destroy };
}

/** Следующий символ совпадает с целью (после toLowerCase; е ≠ ё). */
export function matchesTargetNext(target, composed, nextChar, lang) {
  const i = composed.length;
  if (i >= target.length) return false;
  const want = target[i];
  if (want === " ") return nextChar === " ";
  const a = normalizeChar(nextChar, lang);
  const b = normalizeChar(want, lang);
  return a === b;
}
