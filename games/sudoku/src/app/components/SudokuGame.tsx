import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Clock,
  RotateCcw,
  Home,
  XCircle,
  Trophy,
  Sparkles,
  Pencil,
  Edit3,
  Lightbulb,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Settings,
  X,
  Sun,
  Moon,
  Monitor,
  Undo2,
  ArrowLeft,
  Check,
  LoaderCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { cloneBoard, isBoardSolved, type Board, type Difficulty } from '../utils/sudoku-utils';
import { loadPuzzle } from '../utils/puzzle-loader';
import {
  arePeers,
  cellStatus,
  completedDigits,
  deserializeNotes,
  emptyNotes,
  eraseCell,
  formatTime,
  isBoardFull,
  moveSelection,
  parseBestTimes,
  parseSavedGame,
  placeDigit,
  serializeNotes,
  toggleNote,
  undoMove,
  updateBestTimes,
  type BestTimes,
  type Grid,
  type InputMode,
  type Position,
  type SavedGame,
} from '../utils/game-logic';
import { getTranslation, type Language, type TranslationKey } from '../utils/i18n';
import { playInputSound, suspendAudioContext } from '../utils/sudoku-sounds';

const MAX_MISTAKES = 3;
const SAVE_KEY = 'sudoku-guest-progress-v1';
const LANGUAGE_KEY = 'sudoku-language-v1';
const SOUND_MUTED_KEY = 'sudoku-sound-muted-v1';
const THEME_KEY = 'sudoku-theme-v1';
// Прежний ключ sudoku-highlight-assist-v1 записывался и без участия игрока, поэтому выбором не считается.
const HIGHLIGHT_KEY = 'sudoku-highlight-v2';
const INSTANT_CHECK_KEY = 'sudoku-instant-check-v1';
const BEST_TIMES_KEY = 'sudoku-best-times-v1';

type ThemePreference = 'light' | 'dark' | 'system';

function readStoredTheme(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light' || v === 'system') return v;
  } catch {
    /* ignore */
  }
  return 'system';
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** Сохранённый выбор игрока, иначе язык браузера: ru → русский, остальные → английский. */
function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    /* ignore */
  }
  return navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

const LANGUAGE_OPTIONS: { value: Language; flag: string; label: string }[] = [
  { value: 'ru', flag: 'ru', label: 'Русский' },
  { value: 'en', flag: 'en', label: 'English' },
];

type PendingConfirm = { kind: 'reset' } | { kind: 'new'; difficulty: Difficulty };

function FlagIcon({ code }: { code: 'ru' | 'en' }) {
  if (code === 'ru') {
    return (
      <svg viewBox="0 0 64 48" className="w-6 h-4 rounded-sm" aria-hidden="true">
        <rect width="64" height="16" fill="#ffffff" />
        <rect y="16" width="64" height="16" fill="#0039a6" />
        <rect y="32" width="64" height="16" fill="#d52b1e" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 60 30" className="w-6 h-4 rounded-sm" aria-hidden="true">
      <clipPath id="s">
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id="t">
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath="url(#s)">
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 l60,30 M60,0 l-60,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 l60,30 M60,0 l-60,30" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

const btnBase =
  'touch-manipulation select-none inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors';
const btnPrimary = `${btnBase} bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-500 dark:hover:bg-sky-600 dark:active:bg-sky-700`;
const btnSecondary = `${btnBase} border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:active:bg-slate-600`;
const btnMuted = `${btnBase} border border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200 active:bg-slate-300 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 dark:active:bg-slate-500`;
const cardSurface =
  'rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-800 dark:shadow-md dark:shadow-black/20';
const chipSurface =
  'rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-600 dark:bg-slate-800 dark:shadow-md dark:shadow-black/20';

function SettingSwitch({
  checked,
  onToggle,
  title,
  description,
  testId,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
  description: string;
  testId: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid={testId}
      onClick={onToggle}
      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
        checked
          ? 'border-sky-400 bg-sky-50 dark:border-sky-600 dark:bg-sky-950/40'
          : 'border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-900/50'
      }`}
    >
      <span
        className={`mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
          checked ? 'bg-sky-600 dark:bg-sky-500' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
      <span>
        <span className="block font-semibold text-slate-900 dark:text-slate-100">{title}</span>
        <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{description}</span>
      </span>
    </button>
  );
}

function launchWinConfetti() {
  const duration = 3000;
  const animationEnd = Date.now() + duration;
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
  const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

  const interval = setInterval(() => {
    const timeLeft = animationEnd - Date.now();
    if (timeLeft <= 0) {
      clearInterval(interval);
      return;
    }
    const particleCount = 50 * (timeLeft / duration);
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
    confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
  }, 250);
}

export function SudokuGame() {
  const [language, setLanguage] = useState<Language>(readInitialLanguage);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [solution, setSolution] = useState<Board>([]);
  const [grid, setGrid] = useState<Grid>({ board: [], notes: [], history: [] });
  const { board: currentBoard, notes } = grid;
  const [initialBoard, setInitialBoard] = useState<Board>([]);
  const [selectedCell, setSelectedCell] = useState<Position | null>(null);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [animatingCells, setAnimatingCells] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [inputMode, setInputMode] = useState<InputMode>('normal');
  const [hints, setHints] = useState(0);
  // Доска нового уровня ещё готовится.
  const [generating, setGenerating] = useState<Difficulty | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [bestTimes, setBestTimes] = useState<BestTimes>(() => parseBestTimes(readStored(BEST_TIMES_KEY)));
  const [isNewRecord, setIsNewRecord] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  // Короткие сообщения поверх игры.
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | undefined>(undefined);
  const showNotice = (text: string) => {
    window.clearTimeout(noticeTimerRef.current);
    setNotice(text);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  };
  const [savedGame, setSavedGame] = useState<SavedGame | null>(() => parseSavedGame(readStored(SAVE_KEY)));
  const [soundMuted, setSoundMuted] = useState(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(SOUND_MUTED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => readStoredTheme());
  const [highlightOn, setHighlightOn] = useState(() => readStored(HIGHLIGHT_KEY) !== '0');
  const [instantCheck, setInstantCheck] = useState(() => readStored(INSTANT_CHECK_KEY) !== '0');
  const pausedByVisibilityRef = useRef(false);

  // Ходы разрешены только в идущей партии: ни на паузе, ни после её конца.
  const canPlay = isRunning && !isSolved && !isGameOver;
  const isPaused = difficulty !== null && !isRunning && !isSolved && !isGameOver;
  const statusAt = (row: number, col: number) =>
    cellStatus(currentBoard, initialBoard, solution, row, col, instantCheck);
  const isLocked = (row: number, col: number) => {
    const status = statusAt(row, col);
    return status === 'initial' || status === 'correct';
  };

  const t = (key: TranslationKey) => getTranslation(language, key);

  useEffect(() => {
    document.title = getTranslation(language, 'title');
    document.documentElement.lang = language;
  }, [language]);

  const handleLanguageChange = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    try {
      localStorage.setItem(LANGUAGE_KEY, nextLanguage);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, themePref);
    } catch {
      /* ignore */
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      const dark = themePref === 'dark' || (themePref === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [themePref]);

  const toggleHighlight = () => {
    writeStored(HIGHLIGHT_KEY, highlightOn ? '0' : '1');
    setHighlightOn(!highlightOn);
  };

  const toggleInstantCheck = () => {
    writeStored(INSTANT_CHECK_KEY, instantCheck ? '0' : '1');
    setInstantCheck(!instantCheck);
  };

  const toggleSoundMuted = useCallback(() => {
    setSoundMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_MUTED_KEY, next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const tryEnterFullscreen = useCallback(() => {
    if (document.fullscreenElement) return;
    if (!document.documentElement.requestFullscreen) return;
    void document.documentElement.requestFullscreen().catch(() => {
      // Fullscreen может быть недоступен в окружении браузера/вебвью.
    });
  }, []);

  const restoreSavedGame = useCallback(() => {
    if (!savedGame) return;
    pausedByVisibilityRef.current = false;
    tryEnterFullscreen();

    setDifficulty(savedGame.difficulty);
    setSolution(savedGame.solution);
    setInitialBoard(savedGame.initialBoard);
    setGrid({
      board: savedGame.currentBoard,
      notes: deserializeNotes(savedGame.notes),
      history: savedGame.history,
    });
    setSelectedCell(savedGame.selectedCell);
    setTimer(savedGame.timer);
    setIsRunning(!savedGame.isGameOver);
    setIsSolved(false);
    setMistakes(savedGame.mistakes);
    setHints(savedGame.hints);
    setIsGameOver(savedGame.isGameOver);
    setInputMode(savedGame.inputMode);
  }, [savedGame, tryEnterFullscreen]);

  // Автосохранение прогресса в localStorage. Решённую партию продолжать нечего.
  useEffect(() => {
    if (!difficulty) {
      return;
    }

    try {
      if (isSolved) {
        setSavedGame(null);
        localStorage.removeItem(SAVE_KEY);
        return;
      }
      const payload: SavedGame = {
        difficulty,
        solution,
        currentBoard: grid.board,
        initialBoard,
        selectedCell,
        timer,
        mistakes,
        hints,
        isGameOver,
        inputMode,
        notes: serializeNotes(grid.notes),
        history: grid.history,
      };
      setSavedGame(payload);
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.warn('[Guest Save] persist failed', error);
    }
  }, [difficulty, solution, grid, initialBoard, selectedCell, timer, isSolved, mistakes, hints, isGameOver, inputMode]);

  // При сворачивании вкладки ставим игру на паузу, при возврате возобновляем.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        suspendAudioContext();
        if (isRunning && !isSolved && !isGameOver) {
          pausedByVisibilityRef.current = true;
          setIsRunning(false);
        }
        return;
      }

      if (pausedByVisibilityRef.current && !isSolved && !isGameOver) {
        setIsRunning(true);
      }
      pausedByVisibilityRef.current = false;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isRunning, isSolved, isGameOver]);

  // Таймер
  useEffect(() => {
    let interval: number | undefined;
    if (isRunning && !isSolved && !isGameOver) {
      interval = window.setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => window.clearInterval(interval);
  }, [isRunning, isSolved, isGameOver]);

  // Партия с самого начала: чистая доска, время и ошибки.
  const beginBoard = (puzzle: Board) => {
    pausedByVisibilityRef.current = false;
    setGrid({ board: cloneBoard(puzzle), notes: emptyNotes(), history: [] });
    setSelectedCell(null);
    setTimer(0);
    setIsRunning(true);
    setIsSolved(false);
    setIsNewRecord(false);
    setMistakes(0);
    setIsGameOver(false);
    setInputMode('normal');
  };

  // Начать новую игру
  const startNewGame = async (diff: Difficulty) => {
    if (generating) return;
    tryEnterFullscreen();
    setGenerating(diff);
    const { puzzle, solution: newSolution } = await loadPuzzle(diff);
    setGenerating(null);
    setSolution(newSolution);
    setInitialBoard(puzzle);
    setHints(0);
    setDifficulty(diff);
    beginBoard(puzzle);
  };

  const requestNewGame = (diff: Difficulty) => {
    if (savedGame) setPendingConfirm({ kind: 'new', difficulty: diff });
    else void startNewGame(diff);
  };

  // Сброс игры. Подсказки не обнуляем: подсмотренные цифры той же доски рекорда не дают.
  const resetGame = () => beginBoard(initialBoard);

  const acceptConfirm = () => {
    setPendingConfirm(null);
    if (pendingConfirm?.kind === 'reset') resetGame();
    else if (pendingConfirm) void startNewGame(pendingConfirm.difficulty);
  };

  const backToMenu = () => {
    setDifficulty(null);
    setIsRunning(false);
    setIsGameOver(false);
  };

  // Обработка нажатия на ячейку
  const handleCellClick = (row: number, col: number) => {
    if (canPlay) setSelectedCell([row, col]);
  };

  // Общее завершение хода: победа одинакова после своей цифры и после подсказки.
  const commitMove = (next: Grid, hintsUsed = hints) => {
    setGrid(next);
    if (isBoardSolved(next.board, solution)) {
      const seconds = Math.max(timer, 1);
      const improved = difficulty && updateBestTimes(bestTimes, difficulty, seconds, hintsUsed);
      if (improved) {
        setBestTimes(improved);
        writeStored(BEST_TIMES_KEY, JSON.stringify(improved));
      }
      setIsNewRecord(Boolean(improved));
      setIsSolved(true);
      setIsRunning(false);
      launchWinConfetti();
    } else if (!instantCheck && isBoardFull(next.board)) {
      showNotice(t('boardHasErrors'));
    }
  };

  const animateCell = (row: number, col: number) => {
    const cellKey = `${row}-${col}`;
    setAnimatingCells(prev => new Set(prev).add(cellKey));
    setTimeout(() => {
      setAnimatingCells(prev => {
        const next = new Set(prev);
        next.delete(cellKey);
        return next;
      });
    }, 300);
  };

  // Стирает цифру или заметки выбранной ячейки
  const handleErase = () => {
    if (!canPlay || !selectedCell || isLocked(...selectedCell)) return;
    const next = eraseCell(grid, selectedCell);
    if (next === grid) return;
    commitMove(next);
    playInputSound('erase', soundMuted);
  };

  // Установка числа в ячейку
  const handleNumberInput = (num: number) => {
    if (!canPlay || !selectedCell) return;
    const [row, col] = selectedCell;
    // Нельзя редактировать начальные и заблокированные ячейки
    if (isLocked(row, col)) return;

    if (inputMode === 'notes') {
      const next = toggleNote(grid, selectedCell, num);
      if (next === grid) return;
      commitMove(next);
      playInputSound('note', soundMuted);
      return;
    }

    if (num === currentBoard[row][col]) {
      handleErase();
      return;
    }

    animateCell(row, col);
    commitMove(placeDigit(grid, selectedCell, num));

    if (!instantCheck) {
      playInputSound('tap', soundMuted);
    } else if (num === solution[row][col]) {
      playInputSound('correct', soundMuted);
      // Правильный ответ - небольшая анимация
      confetti({ particleCount: 20, spread: 40, origin: { y: 0.6 }, colors: ['#10b981'] });
    } else {
      playInputSound('wrong', soundMuted);
      const newMistakes = mistakes + 1;
      setMistakes(newMistakes);
      if (newMistakes >= MAX_MISTAKES) {
        setIsGameOver(true);
        setIsRunning(false);
      }
    }
  };

  // Отмена возвращает цифры и заметки, но не ошибки и подсказки.
  const handleUndo = () => {
    if (!canPlay || grid.history.length === 0) return;
    const [{ row, col }] = grid.history[grid.history.length - 1];
    setSelectedCell([row, col]);
    commitMove(undoMove(grid));
    playInputSound('erase', soundMuted);
  };

  // Обработка клавиатуры
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPendingConfirm(null);
        setSettingsOpen(false);
        return;
      }
      if (!canPlay || settingsOpen || pendingConfirm || e.altKey) return;
      if (e.ctrlKey || e.metaKey) {
        // e.code, а не e.key: сочетания работают и в русской раскладке.
        if (e.code === 'KeyZ' && !e.shiftKey) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      const moved = moveSelection(selectedCell, e.key);
      if (moved) {
        e.preventDefault();
        setSelectedCell(moved);
        boardRef.current?.querySelectorAll('button')[moved[0] * 9 + moved[1]]?.focus();
      } else if (e.key >= '1' && e.key <= '9') {
        handleNumberInput(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleErase();
      } else if (e.code === 'KeyN' && !e.repeat) {
        setInputMode(inputMode === 'notes' ? 'normal' : 'notes');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  // Второй шанс после проигрыша: обнуляем ошибки и продолжаем с того же места.
  const continueAfterGameOver = () => {
    setMistakes(0);
    setIsGameOver(false);
    setIsRunning(true);
  };

  // Подсказка: ставим верное значение в выбранную ячейку.
  const applyHint = () => {
    if (!canPlay) return;
    // Без проверки подсказка на заполненной клетке выдала бы, верна ли цифра.
    const usable =
      selectedCell &&
      (instantCheck ? !isLocked(...selectedCell) : currentBoard[selectedCell[0]][selectedCell[1]] === null);
    if (!usable) {
      showNotice(t(instantCheck ? 'selectCellForHint' : 'selectEmptyCellForHint'));
      return;
    }
    const [row, col] = selectedCell;
    setHints(hints + 1);
    animateCell(row, col);
    commitMove(placeDigit(grid, selectedCell, solution[row][col]!), hints + 1);
    playInputSound(instantCheck ? 'correct' : 'tap', soundMuted);
  };

  const confirmDialog = (
    <AnimatePresence>
      {pendingConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 dark:bg-black/60"
          onClick={() => setPendingConfirm(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-text"
            data-testid="confirm-dialog"
            className={`w-full max-w-sm p-6 text-center ${cardSurface}`}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="mb-2 text-xl font-bold text-slate-900 dark:text-slate-100">
              {t(pendingConfirm.kind === 'reset' ? 'confirmResetTitle' : 'confirmNewTitle')}
            </h2>
            <p id="confirm-text" className="mb-5 text-base text-slate-600 dark:text-slate-400">
              {t(pendingConfirm.kind === 'reset' ? 'confirmResetText' : 'confirmNewText')}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                autoFocus
                data-testid="confirm-cancel"
                onClick={() => setPendingConfirm(null)}
                className={`${btnSecondary} flex-1 px-3 py-3`}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                data-testid="confirm-accept"
                onClick={acceptConfirm}
                className={`${btnPrimary} flex-1 px-3 py-3`}
              >
                {t(pendingConfirm.kind === 'reset' ? 'reset' : 'startNew')}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const settingsSheet = (
    <AnimatePresence>
      {settingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 p-4 sm:items-center dark:bg-black/60"
          onClick={() => setSettingsOpen(false)}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={`max-h-[90vh] w-full max-w-md overflow-y-auto p-6 ${cardSurface}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{t('settings')}</h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className={`${btnSecondary} shrink-0 p-2`}
                aria-label={t('settingsClose')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-6 space-y-2">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('language')}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {LANGUAGE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleLanguageChange(option.value)}
                    className={`touch-manipulation select-none rounded-lg border p-2 transition-colors ${
                      language === option.value
                        ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200 dark:border-sky-400 dark:bg-sky-950/50 dark:ring-sky-800'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:hover:border-slate-500'
                    }`}
                    aria-label={`${t('language')}: ${option.label}`}
                  >
                    <FlagIcon code={option.flag as 'ru' | 'en'} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6 space-y-2">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('theme')}</p>
              <div className="flex gap-2">
                {(
                  [
                    { id: 'light' as const, icon: Sun, label: t('themeLight') },
                    { id: 'dark' as const, icon: Moon, label: t('themeDark') },
                    { id: 'system' as const, icon: Monitor, label: t('themeSystem') },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setThemePref(id)}
                    className={`${btnSecondary} flex flex-1 flex-col items-center gap-1 py-3 text-xs ${
                      themePref === id
                        ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200 dark:border-sky-400 dark:bg-sky-950/40 dark:ring-sky-800'
                        : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-center leading-tight">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <SettingSwitch
                checked={instantCheck}
                onToggle={toggleInstantCheck}
                title={t('instantCheck')}
                description={t('instantCheckDesc')}
                testId="setting-instant-check"
              />
              <SettingSwitch
                checked={highlightOn}
                onToggle={toggleHighlight}
                title={t('highlightAssist')}
                description={t('highlightAssistDesc')}
                testId="setting-highlight"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // Экран выбора уровня
  if (!difficulty) {
    return (
      <>
        <div
          className="flex h-full min-h-0 w-full flex-col overflow-hidden touch-manipulation select-none bg-slate-100 dark:bg-slate-950"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto overscroll-y-none p-3 sm:p-4">
          <motion.div
            initial={{ scale: 0.98, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`relative my-auto text-center max-w-md w-full p-6 [@media(max-height:480px)]:max-w-xl [@media(max-height:480px)]:p-3 ${cardSurface}`}
          >
            <a
              href="../"
              data-testid="hub-link"
              className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-lg py-2 pr-2 text-sm font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('allGames')}
            </a>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`${btnSecondary} absolute right-4 top-4 p-2`}
              aria-label={t('settings')}
              title={t('settings')}
            >
              <Settings className="h-5 w-5" />
            </button>

            <div className="mb-6 inline-block [@media(max-height:480px)]:hidden">
              <Sparkles className="w-14 h-14 text-sky-600 dark:text-sky-400" />
            </div>

            <h1 className="text-4xl font-bold text-slate-900 mb-2 [@media(max-height:480px)]:text-2xl [@media(max-height:480px)]:mb-0 dark:text-slate-100">{t('title')}</h1>
            <p className="text-base text-slate-600 mb-8 [@media(max-height:480px)]:mb-3 dark:text-slate-400">{t('selectDifficulty')}</p>

            <div className="space-y-3 [@media(max-height:480px)]:grid [@media(max-height:480px)]:grid-flow-col [@media(max-height:480px)]:auto-cols-fr [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:space-y-0">
              {savedGame && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  data-testid="continue"
                  disabled={generating !== null}
                  onClick={restoreSavedGame}
                  className={`${btnPrimary} w-full flex-col gap-0! py-2 px-6 text-lg`}
                >
                  {t('continueGame')}
                  <span className="text-sm font-medium">
                    {t(savedGame.difficulty)} · {formatTime(savedGame.timer)}
                  </span>
                </motion.button>
              )}

              {[
                { level: 'easy' as Difficulty, label: t('easy'), color: 'bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800' },
                { level: 'medium' as Difficulty, label: t('medium'), color: 'bg-sky-600 hover:bg-sky-700 active:bg-sky-800' },
                { level: 'hard' as Difficulty, label: t('hard'), color: 'bg-violet-600 hover:bg-violet-700 active:bg-violet-800' },
              ].map((item) => (
                <motion.button
                  type="button"
                  key={item.level}
                  data-testid={`difficulty-${item.level}`}
                  whileTap={{ scale: 0.98 }}
                  disabled={generating !== null}
                  onClick={() => requestNewGame(item.level)}
                  className={`${btnBase} relative w-full py-3.5 px-6 text-lg text-white disabled:cursor-wait disabled:opacity-60 [@media(max-height:480px)]:flex-col [@media(max-height:480px)]:gap-0 [@media(max-height:480px)]:py-2 ${item.color}`}
                >
                  {item.label}
                  {generating === item.level ? (
                    <span className="absolute right-4 [@media(max-height:480px)]:static" role="status" aria-label={t('generating')}>
                      <LoaderCircle className="h-5 w-5 animate-spin" />
                    </span>
                  ) : bestTimes[item.level] !== undefined && (
                    <span
                      data-testid={`best-${item.level}`}
                      title={t('bestTime')}
                      className="absolute right-4 inline-flex items-center gap-1 text-sm font-medium tabular-nums [@media(max-height:480px)]:static"
                    >
                      <Trophy className="h-4 w-4" aria-hidden />
                      <span className="sr-only">{t('bestTime')}: </span>
                      {formatTime(bestTimes[item.level]!)}
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          </motion.div>
          </div>
        </div>
        {settingsSheet}
        {confirmDialog}
      </>
    );
  }

  const doneDigits = completedDigits(currentBoard, solution, instantCheck);
  const selectedDigit = selectedCell ? currentBoard[selectedCell[0]][selectedCell[1]] : null;

  return (
    <>
    <div
      className="flex h-full min-h-0 w-full flex-col overflow-hidden touch-manipulation select-none bg-slate-100 dark:bg-slate-950"
      onContextMenu={(e) => e.preventDefault()}
    >
    <div className="sudoku-screen flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-none p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-center lg:gap-6 xl:gap-10 lg:px-6 lg:py-3">
      {/* До lg — как раньше: одна колонка по центру; на десктопе — доска слева, панель справа */}
      <div className="sudoku-left flex flex-col items-center w-full lg:w-auto lg:shrink-0">
      {/* Заголовок и статистика */}
      <div className="sudoku-header mb-3 w-full max-w-2xl sm:mb-6">
        <div className="sudoku-header-row flex justify-between items-center mb-2 gap-2 sm:mb-4">
          <h1 className="sudoku-title text-xl font-bold text-slate-900 sm:text-2xl md:text-3xl dark:text-slate-100">{t('title')}</h1>

          <div className="sudoku-controls flex flex-wrap gap-2 items-center justify-end shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`${btnSecondary} h-10 min-w-10 px-3`}
              aria-label={t('settings')}
              title={t('settings')}
            >
              <Settings className="h-5 w-5" />
            </button>
            {!isSolved && !isGameOver && (
              <button
                type="button"
                data-testid="pause"
                onClick={() => {
                  if (isRunning) {
                    pausedByVisibilityRef.current = false;
                    setIsRunning(false);
                  } else {
                    setIsRunning(true);
                  }
                }}
                className={`${btnSecondary} h-10 min-w-10 px-3`}
                aria-label={isRunning ? t('pause') : t('resume')}
                title={isRunning ? t('pause') : t('resume')}
              >
                {isRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </button>
            )}
            {!isSolved && !isGameOver && (
              <button
                type="button"
                onClick={toggleSoundMuted}
                className={`${btnSecondary} h-10 min-w-10 px-3`}
                aria-label={soundMuted ? t('soundOn') : t('soundOff')}
                title={soundMuted ? t('soundOn') : t('soundOff')}
              >
                {soundMuted ? (
                  <VolumeX className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                ) : (
                  <Volume2 className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                )}
              </button>
            )}
            <div className={`px-3 py-2 md:px-4 ${chipSurface}`}>
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <Clock className="w-5 h-5 text-slate-500 dark:text-slate-400" />
                <span className="font-semibold font-mono tabular-nums">{formatTime(timer)}</span>
              </div>
            </div>

            {instantCheck && (
            <div data-testid="mistakes" className={`px-3 py-2 md:px-4 ${chipSurface}`}>
              <div className="flex items-center gap-2">
                <XCircle className={`w-5 h-5 ${mistakes >= MAX_MISTAKES ? 'text-red-600' : 'text-red-500'}`} />
                <span
                  className={`font-semibold tabular-nums ${mistakes >= MAX_MISTAKES ? 'text-red-600' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  {mistakes}/{MAX_MISTAKES}
                </span>
              </div>
            </div>
            )}
          </div>
        </div>

        <div className={`sudoku-level px-4 py-2 ${chipSurface}`}>
          <p className="text-sm text-slate-700 text-center font-medium dark:text-slate-300">
            {t('level')}: <span className="capitalize">{t(difficulty)}</span>
          </p>
        </div>
      </div>

      {/* Судоку доска */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onContextMenu={(e) => e.preventDefault()}
        className={`sudoku-board relative touch-manipulation mb-3 p-3 sm:mb-6 sm:p-4 md:p-6 lg:mb-0 ${cardSurface}`}
      >
        <div
          ref={boardRef}
          className="grid grid-cols-9 gap-0 touch-manipulation [-webkit-touch-callout:none]"
          onContextMenu={(e) => e.preventDefault()}
        >
          {currentBoard.map((row, rowIndex) => (
            row.map((value, colIndex) => {
              // На паузе доску не показываем совсем, чтобы нельзя было думать без часов.
              const cell = isPaused ? null : value;
              const status = isPaused ? 'neutral' : statusAt(rowIndex, colIndex);
              const isSelected = !isPaused && selectedCell?.[0] === rowIndex && selectedCell?.[1] === colIndex;
              const isAnimating = animatingCells.has(`${rowIndex}-${colIndex}`);
              const isRightBorder = (colIndex + 1) % 3 === 0 && colIndex !== 8;
              const isBottomBorder = (rowIndex + 1) % 3 === 0 && rowIndex !== 8;
              const cellNotes = notes[rowIndex]?.[colIndex] || new Set();
              const hasNotes = !isPaused && cellNotes.size > 0 && cell === null;

              const showHighlight = highlightOn && !isPaused && selectedCell !== null;
              const inCross = showHighlight && arePeers([rowIndex, colIndex], selectedCell);
              const matchDigit = showHighlight && cell !== null && cell === selectedDigit;

              let bgColor = 'bg-white dark:bg-slate-900';
              let textColor = 'text-gray-800 dark:text-slate-100';
              const cursor = isPaused ? 'cursor-default' : 'cursor-pointer';
              
              if (status === 'initial') {
                bgColor = 'bg-gray-100 dark:bg-slate-700';
                textColor = 'text-gray-900 font-bold dark:text-slate-50';
              } else if (status === 'wrong' && cell !== null) {
                // Ошибка важнее подсветки фокуса — иначе синий «selected» перекрывал красный фон.
                bgColor = isSelected ? 'bg-red-100 dark:bg-red-950/55' : 'bg-red-50 dark:bg-red-950/40';
                textColor = 'text-red-600 font-semibold dark:text-red-400';
              } else if (status === 'correct' && cell !== null) {
                bgColor = 'bg-green-50 dark:bg-green-950/35';
                textColor = 'text-green-700 font-semibold dark:text-green-400';
              } else if (isSelected) {
                bgColor = 'bg-blue-100 dark:bg-sky-900/50';
              }

              return (
                <motion.button
                  type="button"
                  key={`${rowIndex}-${colIndex}`}
                  data-testid={`cell-${rowIndex}-${colIndex}`}
                  whileHover={status !== 'initial' && !(status === 'correct' && cell !== null) ? { scale: 1.05 } : {}}
                  whileTap={status !== 'initial' && !(status === 'correct' && cell !== null) ? { scale: 0.95 } : {}}
                  animate={isAnimating ? {
                    scale: [1, 1.2, 1],
                    rotate: [0, 5, -5, 0]
                  } : { scale: 1, rotate: 0 }}
                  transition={{ duration: 0.3 }}
                  onClick={() => handleCellClick(rowIndex, colIndex)}
                  className={`
                    sudoku-cell touch-manipulation select-none w-9 h-9 min-w-9 min-h-9 sm:w-10 sm:h-10 sm:min-w-10 sm:min-h-10 md:w-12 md:h-12 md:min-w-12 md:min-h-12 flex items-center justify-center text-base sm:text-lg md:text-xl
                    transition-all duration-150 relative overflow-hidden
                    ${bgColor} ${textColor} ${cursor}
                    ${
                      isSelected
                        ? status === 'wrong' && cell !== null
                          ? 'ring-2 ring-red-600 ring-inset z-[2]'
                          : 'ring-2 ring-blue-500 ring-inset z-[2] dark:ring-sky-400'
                        : ''
                    }
                    ${isRightBorder || colIndex === 8 ? 'border-r-2 border-r-gray-800 dark:border-r-slate-300' : 'border-r border-r-gray-300 dark:border-r-slate-600'}
                    ${isBottomBorder || rowIndex === 8 ? 'border-b-2 border-b-gray-800 dark:border-b-slate-300' : 'border-b border-b-gray-300 dark:border-b-slate-600'}
                    ${rowIndex === 0 ? 'border-t-2 border-t-gray-800 dark:border-t-slate-300' : ''}
                    ${colIndex === 0 ? 'border-l-2 border-l-gray-800 dark:border-l-slate-300' : ''}
                  `}
                >
                  {(inCross || matchDigit) && !isSelected && (
                    <span
                      className={`pointer-events-none absolute inset-0 z-0 ${
                        matchDigit
                          ? 'bg-amber-400/40 dark:bg-amber-500/35'
                          : 'bg-sky-400/15 dark:bg-sky-400/15'
                      }`}
                      aria-hidden
                    />
                  )}
                  {cell ? (
                    <motion.span
                      className="relative z-[1] select-none"
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                    >
                      {cell}
                    </motion.span>
                  ) : hasNotes ? (
                    <div className="sudoku-notes relative z-[1] grid grid-cols-3 gap-0 w-full h-full select-none text-[7px] sm:text-[8px] md:text-[11px] leading-none text-gray-600 dark:text-slate-300 p-0.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                        <div key={num} className="flex items-center justify-center">
                          {cellNotes.has(num) ? num : ''}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </motion.button>
              );
            })
          ))}
        </div>
        {isPaused && (
          <button
            type="button"
            data-testid="pause-overlay"
            onClick={() => setIsRunning(true)}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-2xl text-slate-800 dark:text-slate-100"
          >
            <span className="text-2xl font-bold">{t('pause')}</span>
            <span className={`${btnPrimary} px-6 py-3`}>
              <Play className="h-5 w-5" />
              {t('resume')}
            </span>
          </button>
        )}
      </motion.div>
      </div>

      <div className="sudoku-panel flex w-full flex-col items-center lg:mx-0 lg:w-80 lg:shrink-0 lg:items-stretch lg:gap-4">
      {/* Переключатель режима */}
      <div className={`sudoku-mode mb-4 flex gap-1 p-1 lg:mb-0 lg:w-full ${chipSurface}`}>
        <button
          type="button"
          disabled={!canPlay}
          aria-pressed={inputMode === 'normal'}
          onClick={() => setInputMode('normal')}
          className={`touch-manipulation select-none flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
            inputMode === 'normal'
              ? 'bg-sky-600 text-white dark:bg-sky-500'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Edit3 className="w-4 h-4" />
          {t('normalMode')}
        </button>
        <button
          type="button"
          data-testid="notes-mode"
          disabled={!canPlay}
          aria-pressed={inputMode === 'notes'}
          title={`${t('notesMode')} (N)`}
          onClick={() => setInputMode('notes')}
          className={`touch-manipulation select-none flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
            inputMode === 'notes'
              ? 'bg-sky-600 text-white dark:bg-sky-500'
              : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Pencil className="w-4 h-4" />
          {t('notesMode')}
        </button>
      </div>

      {/* Цифровая клавиатура */}
      <div
        className={`sudoku-keys mb-6 touch-manipulation p-3 transition-opacity lg:mb-0 lg:w-full ${chipSurface} ${
          !isRunning ? 'pointer-events-none opacity-45' : ''
        }`}
        aria-disabled={!isRunning}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <motion.button
              type="button"
              key={num}
              data-testid={`numpad-${num}`}
              whileTap={{ scale: 0.95 }}
              disabled={!canPlay}
              data-done={doneDigits.has(num) || undefined}
              aria-label={doneDigits.has(num) ? `${num}, ${t('digitDone')}` : undefined}
              onClick={() => handleNumberInput(num)}
              className="sudoku-key relative data-done:text-slate-400! dark:data-done:text-slate-500! touch-manipulation select-none flex h-12 w-12 min-h-12 min-w-12 items-center justify-center rounded-lg border border-transparent text-2xl font-bold text-slate-800 transition-colors hover:border-slate-200 hover:bg-slate-50 active:bg-slate-100 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:active:bg-slate-600"
            >
              {num}
              {doneDigits.has(num) && (
                <Check
                  className="absolute right-0.5 top-0.5 h-3 w-3 text-emerald-600 dark:text-emerald-400"
                  strokeWidth={3}
                  aria-hidden
                />
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Кнопки управления */}
      <div className="sudoku-actions flex flex-wrap justify-center gap-3 lg:grid lg:w-full lg:grid-cols-2">
        <motion.button
          type="button"
          data-testid="undo"
          whileTap={{ scale: 0.98 }}
          onClick={handleUndo}
          disabled={!canPlay || grid.history.length === 0}
          title={`${t('undo')} (Ctrl+Z)`}
          className={`${btnSecondary} px-4 py-3 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <Undo2 className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-300" />
          {t('undo')}
        </motion.button>

        <motion.button
          type="button"
          data-testid="hint"
          whileTap={{ scale: 0.98 }}
          onClick={applyHint}
          disabled={!canPlay}
          className={`${btnPrimary} relative px-4 py-3`}
        >
          <Lightbulb className="h-5 w-5 shrink-0" />
          {t('hint')}
          {hints > 0 && (
            <span
              data-testid="hint-count"
              className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-amber-400 px-1 text-center text-xs leading-5 text-slate-900"
            >
              {hints}
            </span>
          )}
        </motion.button>

        <motion.button
          type="button"
          data-testid="reset"
          whileTap={{ scale: 0.98 }}
          onClick={() => setPendingConfirm({ kind: 'reset' })}
          className={`${btnSecondary} px-4 py-3`}
        >
          <RotateCcw className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-300" />
          {t('reset')}
        </motion.button>

        <motion.button
          type="button"
          data-testid="menu"
          whileTap={{ scale: 0.98 }}
          onClick={backToMenu}
          className={`${btnSecondary} px-4 py-3`}
        >
          <Home className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-300" />
          {t('menu')}
        </motion.button>
      </div>
      </div>
    </div>
    </div>

      {notice && (
        <div
          role="status"
          data-testid="notice"
          className="pointer-events-none fixed left-1/2 top-4 z-[60] w-max max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {notice}
        </div>
      )}

      {/* Модалка победы */}
      <AnimatePresence>
        {isSolved && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 dark:bg-black/60"
            data-testid="win-dialog"
            onClick={backToMenu}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.45 }}
              className={`max-w-md text-center p-8 md:p-10 ${cardSurface}`}
              onClick={(e) => e.stopPropagation()}
            >
              <Trophy className="mx-auto mb-5 h-20 w-20 text-amber-500" />

              <h2 className="mb-2 text-3xl font-bold text-slate-900 dark:text-slate-100">{t('congratulations')}</h2>
              <p className="mb-2 text-lg text-slate-600 dark:text-slate-400">{t('youSolved')}</p>
              <p className="mb-6 text-base text-slate-600 dark:text-slate-400">
                {t('time')}: <span className="font-semibold text-sky-600 dark:text-sky-400">{formatTime(timer)}</span>
                <br />
                {instantCheck && (
                  <>
                    {t('mistakes')}: <span className="font-semibold text-red-600">{mistakes}</span>
                    <br />
                  </>
                )}
                {t('hints')}: <span data-testid="win-hints" className="font-semibold text-amber-600 dark:text-amber-400">{hints}</span>
                {bestTimes[difficulty] !== undefined && (
                  <>
                    <br />
                    {t('bestTime')}:{' '}
                    <span data-testid="win-best" className="font-semibold text-sky-600 dark:text-sky-400">
                      {formatTime(bestTimes[difficulty]!)}
                    </span>
                  </>
                )}
              </p>
              {(isNewRecord || hints > 0) && (
                <p
                  data-testid="win-note"
                  className={`mb-6 text-sm font-semibold ${
                    isNewRecord ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {t(isNewRecord ? 'newRecord' : 'noRecordWithHints')}
                </p>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                data-testid="play-again"
                onClick={backToMenu}
                className={`${btnPrimary} px-8 py-3.5 text-lg`}
              >
                {t('playAgain')}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Модалка проигрыша */}
      <AnimatePresence>
        {isGameOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 dark:bg-black/60"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', duration: 0.45 }}
              className={`max-w-md text-center p-8 md:p-10 ${cardSurface}`}
              onClick={(e) => e.stopPropagation()}
            >
              <XCircle className="mx-auto mb-5 h-20 w-20 text-red-500 [@media(max-height:480px)]:hidden" />

              <h2 className="mb-2 text-3xl font-bold text-slate-900 dark:text-slate-100">{t('gameOver')}</h2>
              <p className="mb-6 text-lg text-slate-600 dark:text-slate-400">{t('tooManyMistakes')}</p>

              <div className="mb-6 space-y-2">
                <motion.button
                  type="button"
                  data-testid="continue-after-game-over"
                  whileTap={{ scale: 0.98 }}
                  onClick={continueAfterGameOver}
                  className={`${btnPrimary} w-full px-4 py-3.5 text-lg`}
                >
                  {t('continueAfterGameOver')}
                </motion.button>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('continueAfterGameOverDesc')}</p>
              </div>

              <div className="flex gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={resetGame}
                  className={`${btnMuted} flex-1 py-3`}
                >
                  {t('tryAgain')}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={backToMenu}
                  className={`${btnSecondary} flex-1 py-3`}
                >
                  {t('backToMenu')}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    {settingsSheet}
    {confirmDialog}
    </>
  );
}
