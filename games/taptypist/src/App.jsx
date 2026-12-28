import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  MULTITAP_TIMEOUT_MS,
  BONUS_TIME_SEC,
  BONUS_TIME_MAX_PER_RUN,
} from "@game/config.js";
import { TOTAL_LEVELS, scoreForLevel, streakMultiplier, timeForLevel } from "@game/game-rules.js";
import { layoutForLang } from "@game/keypad-layout.js";
import { createKeypadEngine, matchesTargetNext } from "@game/keypad-engine.js";
import {
  campaignSentence,
  randomEndlessSentence,
  getEndlessLcdEffect,
  getEndlessLevelAmbience,
} from "@game/sentences.js";
import * as audio from "@game/audio.js";
import * as progress from "@game/progress.js";
import { loadLocale, t } from "./i18n.js";

function digitSub(lang, d) {
  const L = layoutForLang(lang)[d] || "";
  const letters = L.replace(/[0-9]/g, "").trim();
  return letters.slice(0, 5).split("").join(" ");
}

function vibrate(ms = 18) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

/** Сохранённый выбор игрока, иначе язык браузера. */
function initialLang() {
  try {
    const s = localStorage.getItem("taptypist_lang");
    if (s === "ru" || s === "en") return s;
  } catch {
    /* хранилище недоступно */
  }
  return (navigator.language || "").toLowerCase().startsWith("ru") ? "ru" : "en";
}

export function App() {
  const [screen, setScreen] = useState("menu");
  const [lang, setLang] = useState(initialLang);
  const [dict, setDict] = useState(() => loadLocale(lang));
  const [sound, setSound] = useState(true);
  const [bgMusic, setBgMusic] = useState(() => localStorage.getItem("taptypist_bg_music") !== "0");
  const [level, setLevel] = useState(1);
  const [runScore, setRunScore] = useState(0);
  /** Сколько фраз подряд набрано без неверных букв */
  const [streak, setStreak] = useState(0);
  const [target, setTarget] = useState("");
  const [composed, setComposed] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [timerEpoch, setTimerEpoch] = useState(0);
  const [overlay, setOverlay] = useState(null);
  const [endlessUnlocked, setEndlessUnlocked] = useState(() => {
    progress.ensureCampaignPeakAfterUnlock();
    return progress.hasUnlockedEndless();
  });

  const lcdEffect = useMemo(() => getEndlessLcdEffect(target), [target]);

  const keypadRef = useRef(null);
  const gamePhoneStageRef = useRef(null);
  const gamePhoneScalerRef = useRef(null);
  const gamePhoneInnerRef = useRef(null);
  const gamePhoneRef = useRef(null);
  /** Фразы уже показанные в текущем забеге (без повторов, пока не исчерпан пул сложности) */
  const usedPhrasesRef = useRef(new Set());
  /** Уровни уже выигранные в этом забеге — такой уровень снова не начинаем. */
  const beatenLevelsRef = useRef(new Set());
  /** Осталось бонусов «+сек» за текущий забег */
  const bonusLeftRef = useRef(BONUS_TIME_MAX_PER_RUN);
  /** Секунд выдано на уровень вместе с бонусами: потрачено = выдано − осталось */
  const grantedSecRef = useRef(0);
  const streakRef = useRef(0);
  /** На текущей фразе уже была неверная буква */
  const mistakeRef = useRef(false);
  const screenRef = useRef(screen);
  const pausedRef = useRef(paused);
  const langRef = useRef(lang);
  const soundRef = useRef(sound);
  const targetRef = useRef(target);
  const composedRef = useRef(composed);
  const levelRef = useRef(level);
  const runScoreRef = useRef(runScore);
  const timeUpFiredRef = useRef(false);
  const timeLeftRef = useRef(0);
  const [lcdNonce, setLcdNonce] = useState(0);
  const overlayRef = useRef(null);
  const pauseStaticClearTimerRef = useRef(0);

  screenRef.current = screen;
  pausedRef.current = paused;
  langRef.current = lang;
  soundRef.current = sound;
  targetRef.current = target;
  composedRef.current = composed;
  levelRef.current = level;
  runScoreRef.current = runScore;
  timeLeftRef.current = timeLeft;
  overlayRef.current = overlay;

  const play = useCallback((fn) => {
    if (soundRef.current) fn();
  }, []);

  const updateGamePhoneFit = useCallback(() => {
    const stage = gamePhoneStageRef.current;
    const scaler = gamePhoneScalerRef.current;
    const inner = gamePhoneInnerRef.current;
    const phone = gamePhoneRef.current;
    if (!stage || !scaler || !inner || !phone) return;

    const w = phone.offsetWidth;
    const h = phone.offsetHeight;
    const availW = stage.clientWidth;
    const availH = stage.clientHeight;
    if (availW < 2 || availH < 2 || w < 1 || h < 1) return;

    /** Допуск на субпиксели и рамки, чтобы не ужимать «впритык» без необходимости */
    const slack = 6;
    const overflowW = w > availW + slack;
    const overflowH = h > availH + slack;
    if (!overflowW && !overflowH) {
      inner.style.transform = "";
      scaler.style.removeProperty("width");
      scaler.style.height = `${h}px`;
      return;
    }

    /** Ширину стейджа не сужаем: иначе телефон перелэйается в узком контейнере и «схлопывается». */
    const s = Math.min(1, overflowW ? availW / w : 1, overflowH ? availH / h : 1);
    inner.style.transform = `scale(${s})`;
    scaler.style.removeProperty("width");
    scaler.style.height = `${Math.max(1, h * s)}px`;
  }, []);

  useLayoutEffect(() => {
    if (screen !== "game") return undefined;

    const run = () => {
      requestAnimationFrame(updateGamePhoneFit);
    };

    run();
    const ro = new ResizeObserver(run);
    const stage = gamePhoneStageRef.current;
    if (stage) ro.observe(stage);
    const phone = gamePhoneRef.current;
    if (phone) ro.observe(phone);

    window.addEventListener("resize", run);
    return () => {
      window.removeEventListener("resize", run);
      ro.disconnect();
    };
  }, [screen, updateGamePhoneFit]);

  useEffect(() => {
    document.documentElement.lang = lang === "ru" ? "ru" : "en";
  }, [lang]);

  useEffect(() => {
    document.title = t(dict, "docTitle");
  }, [dict]);

  useEffect(() => {
    audio.setAmbientEnabled(bgMusic);
  }, [bgMusic]);

  /** Фон уровня для отдельных фраз: только при вкл. «Тапы» и «Фон», без оверлея победы/геймовера */
  useEffect(() => {
    const amb = getEndlessLevelAmbience(target);
    const want =
      screen === "game" &&
      sound &&
      bgMusic &&
      amb != null &&
      overlay == null;
    if (want) {
      try {
        audio.startEndlessLevelAmbience(amb);
      } catch {
        /* ignore */
      }
    } else {
      audio.stopEndlessLevelAmbience();
    }
  }, [screen, target, sound, bgMusic, overlay]);

  /** Пауза в партии: приглушить пэд, непрерывные помехи, щелчки входа/выхода при включённых SFX */
  useEffect(() => {
    if (screen !== "game") {
      audio.setAmbientPauseMode(false, { uiSfx: false, withPauseNoise: false });
      audio.setEndlessLevelAmbiencePaused(false);
      return;
    }
    audio.setAmbientPauseMode(paused, {
      uiSfx: sound,
      withPauseNoise: sound,
    });
    audio.setEndlessLevelAmbiencePaused(paused);
  }, [screen, paused, bgMusic, sound]);

  const destroyKeypad = useCallback(() => {
    if (keypadRef.current) {
      keypadRef.current.destroy();
      keypadRef.current = null;
    }
  }, []);

  const updateStreak = useCallback((n) => {
    streakRef.current = n;
    setStreak(n);
  }, []);

  const goMenu = useCallback(() => {
    if (screenRef.current === "game") {
      progress.recordPeaksFromCurrentGame(levelRef.current);
    }
    destroyKeypad();
    audio.stopEndlessLevelAmbience();
    setPaused(false);
    setOverlay(null);
    setLevel(1);
    setRunScore(0);
    updateStreak(0);
    setComposed("");
    setTarget("");
    setTimeLeft(0);
    timeUpFiredRef.current = false;
    usedPhrasesRef.current.clear();
    beatenLevelsRef.current.clear();
    bonusLeftRef.current = BONUS_TIME_MAX_PER_RUN;
    setScreen("menu");
  }, [destroyKeypad, updateStreak]);

  const resumeWithBonusRef = useRef(() => {});

  const onTimeUpRef = useRef(() => {});
  const onTimeUp = useCallback(() => {
    if (timeUpFiredRef.current) return;
    timeUpFiredRef.current = true;
    destroyKeypad();
    audio.stopEndlessLevelAmbience();
    play(() => audio.sounds.gameOver());
    progress.recordBestScore(runScoreRef.current);
    progress.recordPeaksFromCurrentGame(levelRef.current);
    const left = bonusLeftRef.current;
    setOverlay({
      title: t(dict, "gameOver"),
      text: `${t(dict, "level")} ${levelRef.current}\n${t(dict, "totalScore")}: ${runScoreRef.current}\n${
        left > 0
          ? t(dict, "bonusTimeHint", {
              left,
              max: BONUS_TIME_MAX_PER_RUN,
              sec: BONUS_TIME_SEC,
            })
          : t(dict, "bonusTimeNoneLeft")
      }`,
      buttons: [
        {
          text: t(dict, "btnMenu"),
          primary: left === 0,
          onClick: () => goMenu(),
        },
        ...(left > 0
          ? [
              {
                text: t(dict, "btnBonusTime", {
                  sec: BONUS_TIME_SEC,
                  left,
                  max: BONUS_TIME_MAX_PER_RUN,
                }),
                primary: true,
                onClick: () => {
                  bonusLeftRef.current -= 1;
                  resumeWithBonusRef.current();
                },
              },
            ]
          : []),
      ],
    });
  }, [destroyKeypad, dict, goMenu, play]);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  const onLevelSuccess = useCallback(() => {
    destroyKeypad();
    audio.stopEndlessLevelAmbience();
    const points = scoreForLevel({
      phrase: targetRef.current,
      lang: langRef.current,
      elapsedSec: grantedSecRef.current - timeLeftRef.current,
      streak: streakRef.current,
    });
    const add = points.total;
    if (!mistakeRef.current) updateStreak(streakRef.current + 1);
    const newTotal = runScoreRef.current + add;
    runScoreRef.current = newTotal;
    setRunScore(newTotal);
    play(() => audio.sounds.levelWin());

    const doneLevel = levelRef.current;
    beatenLevelsRef.current.add(doneLevel);
    progress.recordPeaksFromCurrentGame(doneLevel);
    const beatLastCampaignLevel = doneLevel === TOTAL_LEVELS;
    progress.recordBestScore(newTotal);
    if (beatLastCampaignLevel) {
      progress.clearRun();
      progress.recordCampaignComplete();
      setEndlessUnlocked(true);
    }
    const title = beatLastCampaignLevel ? t(dict, "allComplete") : t(dict, "levelComplete");
    const lines = [
      `${t(dict, "score")}: +${add}`,
      t(dict, "scoreBreakdown", points),
      `${t(dict, "totalScore")}: ${newTotal}`,
    ];
    if (beatLastCampaignLevel) lines.push("", t(dict, "allCompleteEndlessHint"));
    const text = lines.join("\n");

    setOverlay({
      title,
      text,
      buttons: [
        {
          text: t(dict, "btnMenu"),
          onClick: () => goMenu(),
        },
        {
          text: t(dict, beatLastCampaignLevel ? "btnEndless" : "btnContinue"),
          primary: true,
          onClick: () => {
            setOverlay(null);
            const nextLv = doneLevel + 1;
            levelRef.current = nextLv;
            setLevel(nextLv);
            timeUpFiredRef.current = false;
            setTimerEpoch((e) => e + 1);
            beginLevelRef.current?.();
          },
        },
      ],
    });
  }, [destroyKeypad, dict, goMenu, play, updateStreak]);

  const beginLevelRef = useRef(null);

  const beginLevel = useCallback(() => {
    destroyKeypad();
    audio.stopEndlessLevelAmbience();
    let lv = levelRef.current;
    while (beatenLevelsRef.current.has(lv) && lv <= TOTAL_LEVELS) {
      lv += 1;
    }
    levelRef.current = lv;
    setLevel(lv);
    const tgt =
      lv > TOTAL_LEVELS
        ? randomEndlessSentence(langRef.current, usedPhrasesRef.current)
        : campaignSentence(langRef.current, lv, usedPhrasesRef.current);
    setTarget(tgt);
    targetRef.current = tgt;
    setComposed("");
    composedRef.current = "";
    const t0 = timeForLevel(lv, tgt, langRef.current);
    grantedSecRef.current = t0;
    mistakeRef.current = false;
    setTimeLeft(t0);
    setPaused(false);
    timeUpFiredRef.current = false;
    keypadRef.current = createKeypadEngine(langRef.current, handleCommitRef.current, {
      timeoutMs: MULTITAP_TIMEOUT_MS,
    });
    setLcdNonce((n) => n + 1);
    if (soundRef.current) {
      try {
        audio.playEndlessLevelStinger(tgt);
      } catch {
        /* ignore */
      }
    }
  }, [destroyKeypad]);

  beginLevelRef.current = beginLevel;

  useEffect(() => {
    resumeWithBonusRef.current = () => {
      setOverlay(null);
      timeUpFiredRef.current = false;
      const bonus = BONUS_TIME_SEC;
      grantedSecRef.current += bonus;
      setTimeLeft(bonus);
      timeLeftRef.current = bonus;
      destroyKeypad();
      keypadRef.current = createKeypadEngine(langRef.current, handleCommitRef.current, {
        timeoutMs: MULTITAP_TIMEOUT_MS,
      });
      setLcdNonce((n) => n + 1);
      setTimerEpoch((e) => e + 1);
    };
  }, [destroyKeypad]);

  const handleCommit = useCallback(
    (ch) => {
      if (pausedRef.current || screenRef.current !== "game") return;
      const tgt = targetRef.current;
      const comp = composedRef.current;
      if (!matchesTargetNext(tgt, comp, ch, langRef.current)) {
        mistakeRef.current = true;
        updateStreak(0);
        play(() => audio.sounds.error());
        vibrate(40);
        const lcd = document.getElementById("lcd");
        if (lcd) {
          lcd.classList.remove("lcd--shake");
          void lcd.offsetWidth;
          lcd.classList.add("lcd--shake");
        }
        return;
      }
      const next = comp + ch;
      composedRef.current = next;
      setComposed(next);
      setLcdNonce((n) => n + 1);
      play(() => audio.sounds.commitOk());
      if (next.length === tgt.length) {
        onLevelSuccess();
      }
    },
    [onLevelSuccess, play, updateStreak],
  );

  const handleCommitRef = useRef(handleCommit);
  handleCommitRef.current = handleCommit;

  /** Сброс таймера при уходе с игрового экрана (в т.ч. «меню» телефона и любые переходы) */
  useEffect(() => {
    if (screen !== "game") {
      setTimeLeft(0);
    }
  }, [screen]);

  /** Пока открыт оверлей (победа, гейм овер и т.д.) или пауза, таймер не тикает */
  useEffect(() => {
    if (screen !== "game" || paused || overlay != null) return;
    let id = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 0.1;
        if (next <= 0) {
          clearInterval(id);
          queueMicrotask(() => onTimeUpRef.current?.());
          return 0;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(id);
  }, [screen, paused, timerEpoch, overlay]);

  const startNewRun = useCallback(() => {
    progress.clearRun();
    audio.unlockAudio();
    usedPhrasesRef.current.clear();
    beatenLevelsRef.current.clear();
    bonusLeftRef.current = BONUS_TIME_MAX_PER_RUN;
    levelRef.current = 1;
    runScoreRef.current = 0;
    setLevel(1);
    setRunScore(0);
    updateStreak(0);
    setScreen("game");
    beginLevelRef.current?.();
    setTimerEpoch((e) => e + 1);
  }, [updateStreak]);

  const startEndlessOnlyRun = useCallback(() => {
    progress.clearRun();
    audio.unlockAudio();
    usedPhrasesRef.current.clear();
    beatenLevelsRef.current.clear();
    bonusLeftRef.current = BONUS_TIME_MAX_PER_RUN;
    levelRef.current = TOTAL_LEVELS + 1;
    runScoreRef.current = 0;
    setLevel(TOTAL_LEVELS + 1);
    setRunScore(0);
    updateStreak(0);
    setScreen("game");
    beginLevelRef.current?.();
    setTimerEpoch((e) => e + 1);
  }, [updateStreak]);

  const togglePause = useCallback(() => {
    if (screenRef.current !== "game") return;
    setPaused((p) => !p);
  }, []);

  const flashKey = (el) => {
    if (!el) return;
    el.classList.add("key--pressed");
    setTimeout(() => el.classList.remove("key--pressed"), 110);
  };

  const signalPauseBlocked = useCallback(
    (el) => {
      flashKey(el);
      play(() => audio.sounds.pauseBlocked());
      vibrate(24);
      const lcd = document.getElementById("lcd");
      if (!lcd) return;
      if (pauseStaticClearTimerRef.current) {
        clearTimeout(pauseStaticClearTimerRef.current);
        pauseStaticClearTimerRef.current = 0;
      }
      lcd.classList.remove("lcd--pause-static");
      void lcd.offsetWidth;
      lcd.classList.add("lcd--pause-static");
      pauseStaticClearTimerRef.current = window.setTimeout(() => {
        lcd.classList.remove("lcd--pause-static");
        pauseStaticClearTimerRef.current = 0;
      }, 400);
    },
    [play],
  );

  const onDigitPress = useCallback(
    (digit, el) => {
      if (screenRef.current !== "game") return;
      if (pausedRef.current) {
        signalPauseBlocked(el);
        return;
      }
      flashKey(el);
      play(() => audio.sounds.key());
      if (digit === "*") {
        keypadRef.current?.cancelPending?.();
        if (composedRef.current.length > 0) {
          const s = composedRef.current.slice(0, -1);
          composedRef.current = s;
          setComposed(s);
        }
        setLcdNonce((n) => n + 1);
        return;
      }
      if (digit === "#") {
        keypadRef.current?.flushPending?.();
        setLcdNonce((n) => n + 1);
        return;
      }
      keypadRef.current?.onDigit(digit);
      setLcdNonce((n) => n + 1);
    },
    [play, signalPauseBlocked],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (screenRef.current !== "game") return;
      if (overlayRef.current != null) {
        /** Окно результата: Enter нажимает кнопку в фокусе, но не от удержания клавиши после набора. */
        if (e.repeat && (e.code === "Enter" || e.code === "NumpadEnter")) e.preventDefault();
        return;
      }
      const map = {
        Digit0: "0",
        Digit1: "1",
        Digit2: "2",
        Digit3: "3",
        Digit4: "4",
        Digit5: "5",
        Digit6: "6",
        Digit7: "7",
        Digit8: "8",
        Digit9: "9",
        Numpad0: "0",
        Numpad1: "1",
        Numpad2: "2",
        Numpad3: "3",
        Numpad4: "4",
        Numpad5: "5",
        Numpad6: "6",
        Numpad7: "7",
        Numpad8: "8",
        Numpad9: "9",
      };
      if (map[e.code]) {
        e.preventDefault();
        const el = document.querySelector(`#keys-digits .key[data-digit="${map[e.code]}"]`);
        onDigitPress(map[e.code], el);
      } else if (e.code === "Backspace" || e.code === "NumpadDecimal") {
        e.preventDefault();
        const el = document.querySelector('#keys-digits .key[data-digit="*"]');
        onDigitPress("*", el);
      } else if (e.code === "Enter" || e.code === "NumpadEnter") {
        e.preventDefault();
        const el = document.querySelector('#keys-digits .key[data-digit="#"]');
        onDigitPress("#", el);
      } else if (e.code === "KeyP") {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDigitPress, togglePause]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        if (screenRef.current !== "game" || pausedRef.current) return;
        if (overlayRef.current != null) return;
        setPaused(true);
        return;
      }
      /** После возврата на вкладку — восстановить шум паузы, если партия ещё на паузе. */
      if (screenRef.current === "game" && pausedRef.current) {
        audio.setAmbientPauseMode(true, {
          uiSfx: false,
          withPauseNoise: soundRef.current,
        });
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /** Главная кнопка окна результата сразу в фокусе. */
  useLayoutEffect(() => {
    if (overlay != null) document.querySelector("#overlay-actions .btn-primary")?.focus();
  }, [overlay]);

  const setLangTo = useCallback((next) => {
    if (screenRef.current === "game") return;
    const key = next === "ru" ? "ru" : "en";
    if (langRef.current === key) return;
    langRef.current = key;
    setLang(key);
    localStorage.setItem("taptypist_lang", key);
    setDict(loadLocale(key));
    audio.unlockAudio();
  }, []);

  const digitRows = useMemo(
    () => [
      ["1", "2", "3"],
      ["4", "5", "6"],
      ["7", "8", "9"],
      ["*", "0", "#"],
    ],
    [],
  );

  void lcdNonce;
  const ghost = keypadRef.current?.currentPendingChar?.() || "";

  /** Рекорды перечитываются при каждой смене экрана, в т.ч. при возврате в меню. */
  const menuBest = useMemo(() => progress.getBestScore(), [screen]);
  const menuBestCampaign = useMemo(() => progress.getBestCampaignLevel(), [screen]);
  const menuBestEndless = useMemo(() => progress.getBestEndlessWave(), [screen]);

  const langToggleAria =
    screen === "game" ? t(dict, "langDisabledDuringGame") : lang === "ru" ? t(dict, "langAriaRu") : t(dict, "langAriaEn");

  return (
    <div
      class={`app${screen === "game" ? " app--in-game" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      <header class="topbar">
        <span class="logo" data-i18n="appTitle">
          {t(dict, "appTitle")}
        </span>
        <button
          type="button"
          class="chip chip--icon chip--audio"
          aria-pressed={sound ? "true" : "false"}
          aria-label={t(dict, sound ? "soundOn" : "soundOff")}
          title={t(dict, sound ? "soundOn" : "soundOff")}
          onClick={() => {
            setSound((s) => !s);
            audio.unlockAudio();
          }}
        >
          {sound ? (
            <svg
              class="icon-sound"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H2v6h4l5 4V5z" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a9 9 0 0 1 0 14.14" />
            </svg>
          ) : (
            <svg
              class="icon-sound"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M11 5 6 9H2v6h4l5 4V5z" />
              <path d="m22 9-6 6" />
              <path d="m16 9 6 6" />
            </svg>
          )}
          <span class="chip-audio__cap" data-i18n="audioChipSfx">
            {t(dict, "audioChipSfx")}
          </span>
        </button>
        <button
          type="button"
          class="chip chip--icon chip--audio"
          aria-pressed={bgMusic ? "true" : "false"}
          aria-label={t(dict, bgMusic ? "bgMusicOn" : "bgMusicOff")}
          title={t(dict, bgMusic ? "bgMusicOn" : "bgMusicOff")}
          onClick={() => {
            audio.unlockAudio();
            setBgMusic((m) => {
              const next = !m;
              localStorage.setItem("taptypist_bg_music", next ? "1" : "0");
              return next;
            });
          }}
        >
          {bgMusic ? (
            <svg
              class="icon-bgmusic"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          ) : (
            <svg
              class="icon-bgmusic"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
              <path d="m2 2 20 20" />
            </svg>
          )}
          <span class="chip-audio__cap" data-i18n="audioChipMusic">
            {t(dict, "audioChipMusic")}
          </span>
        </button>
        <button
          type="button"
          class="chip chip--icon"
          disabled={screen === "game"}
          aria-pressed={lang === "ru" ? "true" : "false"}
          aria-label={langToggleAria}
          title={langToggleAria}
          onClick={() => setLangTo(lang === "ru" ? "en" : "ru")}
        >
          <span class="lang-toggle__glyph" aria-hidden="true">
            {lang === "ru" ? "🇷🇺" : "🇬🇧"}
          </span>
        </button>
      </header>

      <p class="tagline" data-i18n="tagline">
        {t(dict, "tagline")}
      </p>

      <section id="screen-menu" class={`screen card${screen === "menu" ? " screen--active" : ""}`}>
        <div class="screen-fill-scroll">
          <div class="menu-actions">
            <button
              type="button"
              class="btn btn-primary"
              onClick={startNewRun}
              data-i18n="btnPlay"
            >
              {t(dict, "btnPlay")}
            </button>
            {endlessUnlocked ? (
              <button
                type="button"
                class="btn"
                onClick={startEndlessOnlyRun}
                data-i18n="btnEndless"
              >
                {t(dict, "btnEndless")}
              </button>
            ) : null}
            <button
              type="button"
              class="btn"
              onClick={() => setScreen("how")}
              data-i18n="btnHow"
            >
              {t(dict, "btnHow")}
            </button>
          </div>
          <p class="hint muted" data-i18n="bestCampaignLine">
            {menuBestCampaign > 0
              ? t(dict, "bestCampaignLine", { n: menuBestCampaign, max: TOTAL_LEVELS })
              : t(dict, "bestCampaignLineNone")}
          </p>
          {endlessUnlocked ? (
            <p class="hint muted" data-i18n="bestEndlessLine">
              {menuBestEndless > 0
                ? t(dict, "bestEndlessLine", { n: menuBestEndless, mark: t(dict, "endlessMark") })
                : t(dict, "bestEndlessLineNone")}
            </p>
          ) : null}
          {menuBest > 0 ? (
            <p class="hint muted" data-i18n="bestScoreMenu">
              {t(dict, "bestScoreMenu", { score: menuBest })}
            </p>
          ) : null}
          <p class="hint hub-link">
            <a href="../" data-i18n="allGames">
              {t(dict, "allGames")}
            </a>
          </p>
        </div>
      </section>

      <section id="screen-how" class={`screen card${screen === "how" ? " screen--active" : ""}`}>
        <h2 data-i18n="howTitle">{t(dict, "howTitle")}</h2>
        <div class="how-content">
          <p class="how-body" data-i18n="howBody">
            {t(dict, "howBody")}
          </p>
          <p class="how-rules hint muted" data-i18n="howRules">
            {t(dict, "howRules")}
          </p>
        </div>
        <button type="button" class="btn" onClick={() => setScreen("menu")} data-i18n="btnBack">
          {t(dict, "btnBack")}
        </button>
      </section>

      <section
        id="screen-game"
        class={`screen${screen === "game" ? " screen--active" : ""}`}
        inert={overlay != null}
      >
        <div class="hud">
          <span>
            <span data-i18n="level">{t(dict, "level")}</span>:{" "}
            <strong id="hud-level">
              {level > TOTAL_LEVELS
                ? `${t(dict, "endlessMark")} ${level - TOTAL_LEVELS}`
                : level}
            </strong>
          </span>
          <span>
            <span data-i18n="score">{t(dict, "score")}</span>: <strong id="hud-score">{runScore}</strong>{" "}
            <span
              id="hud-streak"
              class={streak > 0 ? "hud__streak hud__streak--on" : "hud__streak"}
              title={t(dict, "streakTitle")}
            >
              ×{streakMultiplier(streak)}
            </span>
          </span>
          <span>
            <span data-i18n="time">{t(dict, "time")}</span>:{" "}
            <strong id="hud-time">
              {timeLeft.toFixed(1)}
              {t(dict, "timeSecSuffix")}
            </strong>
          </span>
        </div>

        <div class="game-phone-stage" ref={gamePhoneStageRef}>
          <div class="game-phone-scaler" ref={gamePhoneScalerRef}>
            <div class="game-phone-scaler__inner" ref={gamePhoneInnerRef}>
              <div class="phone" ref={gamePhoneRef}>
                <div class="phone__speaker" />
                <div
                  id="lcd"
                  class={`lcd${paused ? " lcd--paused" : ""}${lcdEffect === "blue" ? " lcd--tint-blue" : ""}`}
                >
                  {lcdEffect ? (
                    <div class={`lcd-fx lcd-fx--${lcdEffect}`} aria-hidden="true" />
                  ) : null}
                  <div class="lcd-body">
                    <div class="lcd__row lcd__label" data-i18n="target">
                      {t(dict, "target")}
                    </div>
                    <div id="lcd-target" class="lcd__target">
                      {target}
                    </div>
                    <div class="lcd__row lcd__label" data-i18n="yourInput">
                      {t(dict, "yourInput")}
                    </div>
                    <div id="lcd-input" class="lcd__input">
                      {composed}
                    </div>
                    <div id="lcd-preview" class="lcd__preview">
                      {ghost ? `[${ghost}]` : ""}
                    </div>
                  </div>
                  {paused ? (
                    <div class="lcd-pause-veil" aria-hidden="true">
                      <div class="lcd-pause-title">{t(dict, "pauseScreenTitle")}</div>
                      <div class="lcd-pause-hint">{t(dict, "pauseResumeHint")}</div>
                    </div>
                  ) : null}
                </div>
                <div class="keys keys--nav">
                  <button
                    type="button"
                    class={`key key--soft${paused ? " key--pause-active" : ""}`}
                    title={paused ? t(dict, "pauseCloseLabel") : t(dict, "pauseOpenLabel")}
                    aria-label={paused ? t(dict, "pauseCloseLabel") : t(dict, "pauseOpenLabel")}
                    onClick={togglePause}
                  >
                    {paused ? "▶" : "‖"}
                  </button>
                  <span class="brand" data-i18n="appTitle">
                    {t(dict, "appTitle")}
                  </span>
                  <button
                    type="button"
                    class="key key--soft"
                    title={t(dict, "btnMenu")}
                    onClick={() => {
                      if (screenRef.current !== "game") return;
                      goMenu();
                    }}
                  >
                    ⌂
                  </button>
                </div>
                <div
                  class={`keys keys--grid${paused ? " keys--paused" : ""}`}
                  id="keys-digits"
                  aria-label={t(dict, "keypadAria")}
                  onClick={(e) => {
                    const tEl = e.target.closest(".key");
                    if (!tEl) return;
                    const d = tEl.dataset.digit;
                    if (d) onDigitPress(d, tEl);
                  }}
                >
                  {digitRows.flat().map((d) => (
                    <button type="button" class="key" data-digit={d} key={d}>
                      {d === "*" ? (
                        <span>
                          ✱<sub>{t(dict, "keypadSubStar")}</sub>
                        </span>
                      ) : d === "#" ? (
                        <span>
                          #<sub>{t(dict, "keypadSubHash")}</sub>
                        </span>
                      ) : (
                        <span>
                          {d}
                          <sub>{digitSub(lang, d)}</sub>
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="screen-overlay"
        class={`overlay${overlay ? " overlay--open" : ""}`}
        aria-hidden={overlay ? "false" : "true"}
      >
        <div class={`overlay__panel card pop-in${overlay ? "" : ""}`} id="overlay-panel">
          {overlay ? (
            <>
              <h2 id="overlay-title">{overlay.title}</h2>
              <p id="overlay-text" class="overlay__text">
                {overlay.text}
              </p>
              <div class="overlay__actions" id="overlay-actions">
                {(overlay.buttons || []).map((b, i) => (
                  <button type="button" key={i} class={b.primary ? "btn btn-primary" : "btn"} onClick={b.onClick}>
                    {b.text}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </section>

    </div>
  );
}
