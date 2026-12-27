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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  generatePuzzle,
  isBoardSolved,
  isCorrectNumber,
  cloneBoard,
  type Board,
  type Difficulty,
} from '../utils/sudoku-utils';
import { getTranslation, type Language } from '../utils/i18n';
import { playInputSound, suspendAudioContext } from '../utils/sudoku-sounds';

type CellStatus = 'initial' | 'correct' | 'wrong' | 'neutral';
type InputMode = 'normal' | 'notes';

const MAX_MISTAKES = 3;
const SAVE_KEY = 'sudoku-guest-progress-v1';
const LANGUAGE_KEY = 'sudoku-language-v1';
const SOUND_MUTED_KEY = 'sudoku-sound-muted-v1';
const THEME_KEY = 'sudoku-theme-v1';
const HIGHLIGHT_ASSIST_KEY = 'sudoku-highlight-assist-v1';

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

function readHighlightAssist(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(HIGHLIGHT_ASSIST_KEY) === '1';
  } catch {
    return false;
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

type SerializedGameState = {
  difficulty: Difficulty;
  solution: Board;
  currentBoard: Board;
  initialBoard: Board;
  selectedCell: [number, number] | null;
  timer: number;
  isRunning: boolean;
  isSolved: boolean;
  cellStatuses: CellStatus[][];
  mistakes: number;
  isGameOver: boolean;
  inputMode: InputMode;
  notes: number[][][];
};

function serializeNotes(notes: Set<number>[][]): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]));
}

function deserializeNotes(notes: number[][][]): Set<number>[][] {
  return notes.map((row) => row.map((cell) => new Set<number>(cell)));
}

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

export function SudokuGame() {
  const [language, setLanguage] = useState<Language>(readInitialLanguage);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [solution, setSolution] = useState<Board>([]);
  const [currentBoard, setCurrentBoard] = useState<Board>([]);
  const [initialBoard, setInitialBoard] = useState<Board>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [timer, setTimer] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isSolved, setIsSolved] = useState(false);
  const [cellStatuses, setCellStatuses] = useState<CellStatus[][]>([]);
  const [animatingCells, setAnimatingCells] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [inputMode, setInputMode] = useState<InputMode>('normal');
  const [notes, setNotes] = useState<Set<number>[][]>([]);
  // Короткие сообщения поверх игры.
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | undefined>(undefined);
  const showNotice = (text: string) => {
    window.clearTimeout(noticeTimerRef.current);
    setNotice(text);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2500);
  };
  const [savedGame, setSavedGame] = useState<SerializedGameState | null>(null);
  const [soundMuted, setSoundMuted] = useState(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(SOUND_MUTED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themePref, setThemePref] = useState<ThemePreference>(() => readStoredTheme());
  const [highlightAssist, setHighlightAssist] = useState(() => readHighlightAssist());
  const [highlightPeek, setHighlightPeek] = useState<{
    digit: number;
    sourceRow: number;
    sourceCol: number;
  } | null>(null);
  const pausedByVisibilityRef = useRef(false);

  const t = (key: keyof typeof import('../utils/i18n').translations.ru) => getTranslation(language, key);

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

  useEffect(() => {
    try {
      localStorage.setItem(HIGHLIGHT_ASSIST_KEY, highlightAssist ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [highlightAssist]);

  useEffect(() => {
    if (!highlightAssist) setHighlightPeek(null);
  }, [highlightAssist]);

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

  // Читаем сохранение гостя и показываем "Продолжить игру" на старте.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;

      const saved = JSON.parse(raw) as SerializedGameState;
      if (!saved?.difficulty) return;
      setSavedGame(saved);
    } catch (error) {
      console.warn('[Guest Save] restore failed', error);
    }
  }, []);

  const restoreSavedGame = useCallback(() => {
    if (!savedGame) return;
    tryEnterFullscreen();

    setDifficulty(savedGame.difficulty);
    setSolution(savedGame.solution);
    setCurrentBoard(savedGame.currentBoard);
    setInitialBoard(savedGame.initialBoard);
    setSelectedCell(savedGame.selectedCell);
    setTimer(savedGame.timer);
    setIsRunning(savedGame.isRunning);
    setIsSolved(savedGame.isSolved);
    setCellStatuses(savedGame.cellStatuses);
    setMistakes(savedGame.mistakes);
    setIsGameOver(savedGame.isGameOver);
    setInputMode(savedGame.inputMode);
    setNotes(deserializeNotes(savedGame.notes));
    setHighlightPeek(null);
  }, [savedGame, tryEnterFullscreen]);

  // Автосохранение прогресса в localStorage для гостевого режима.
  useEffect(() => {
    if (!difficulty) {
      return;
    }

    const payload: SerializedGameState = {
      difficulty,
      solution,
      currentBoard,
      initialBoard,
      selectedCell,
      timer,
      isRunning,
      isSolved,
      cellStatuses,
      mistakes,
      isGameOver,
      inputMode,
      notes: serializeNotes(notes),
    };

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      setSavedGame(payload);
    } catch (error) {
      console.warn('[Guest Save] persist failed', error);
    }
  }, [
    difficulty,
    solution,
    currentBoard,
    initialBoard,
    selectedCell,
    timer,
    isRunning,
    isSolved,
    cellStatuses,
    mistakes,
    isGameOver,
    inputMode,
    notes,
  ]);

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
    let interval: NodeJS.Timeout;
    if (isRunning && !isSolved && !isGameOver) {
      interval = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRunning, isSolved, isGameOver]);

  // Форматирование времени
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Начать новую игру
  const startNewGame = useCallback((diff: Difficulty) => {
    pausedByVisibilityRef.current = false;
    tryEnterFullscreen();
    const { puzzle: newPuzzle, solution: newSolution } = generatePuzzle(diff);
    setSolution(newSolution);
    setCurrentBoard(cloneBoard(newPuzzle));
    setInitialBoard(cloneBoard(newPuzzle));
    setDifficulty(diff);
    setSelectedCell(null);
    setTimer(0);
    setIsRunning(true);
    setIsSolved(false);
    setMistakes(0);
    setIsGameOver(false);
    setInputMode('normal');
    
    // Инициализация статусов ячеек
    const statuses: CellStatus[][] = Array(9).fill(null).map((_, row) =>
      Array(9).fill(null).map((_, col) =>
        newPuzzle[row][col] !== null ? 'initial' : 'neutral'
      )
    );
    setCellStatuses(statuses);
    
    // Инициализация заметок
    const newNotes: Set<number>[][] = Array(9).fill(null).map(() =>
      Array(9).fill(null).map(() => new Set<number>())
    );
    setNotes(newNotes);
    setSavedGame(null);
    setHighlightPeek(null);
  }, [tryEnterFullscreen]);

  // Обработка нажатия на ячейку
  const handleCellClick = (row: number, col: number) => {
    if (isSolved || isGameOver) return;
    const status = cellStatuses[row][col];
    const val = currentBoard[row][col];

    const isNonEditable = status === 'initial' || (status === 'correct' && val !== null);
    if (isNonEditable) {
      if (highlightAssist && val != null) {
        setHighlightPeek({ digit: val, sourceRow: row, sourceCol: col });
      }
      return;
    }

    if (status === 'neutral' || status === 'correct' || status === 'wrong') {
      setHighlightPeek(null);
      setSelectedCell([row, col]);
    }
  };

  // Установка числа в ячейку
  const handleNumberInput = (num: number) => {
    if (!isRunning || isSolved || isGameOver) return;
    if (selectedCell) {
      setHighlightPeek(null);
      const [row, col] = selectedCell;
      const status = cellStatuses[row][col];
      
      // Нельзя редактировать начальные и заблокированные ячейки
      if (status === 'initial' || (status === 'correct' && currentBoard[row][col] !== null)) return;
      
      if (inputMode === 'notes') {
        // Режим заметок
        const newNotes = notes.map(r => r.map(c => new Set(c)));
        if (newNotes[row][col].has(num)) {
          newNotes[row][col].delete(num);
        } else {
          newNotes[row][col].add(num);
        }
        setNotes(newNotes);
        playInputSound('note', soundMuted);
      } else {
        // Обычный режим
        const newBoard = cloneBoard(currentBoard);
        const newStatuses = cellStatuses.map(r => [...r]);
        const newNotes = notes.map(r => r.map(c => new Set(c)));
        
        if (num === currentBoard[row][col]) {
          // Удаление числа
          newBoard[row][col] = null;
          newStatuses[row][col] = 'neutral';
          playInputSound('erase', soundMuted);
        } else {
          // Установка числа
          newBoard[row][col] = num;
          newNotes[row][col].clear(); // Очищаем заметки при вводе числа
          
          // Анимация заполнения
          const cellKey = `${row}-${col}`;
          setAnimatingCells(prev => new Set(prev).add(cellKey));
          setTimeout(() => {
            setAnimatingCells(prev => {
              const next = new Set(prev);
              next.delete(cellKey);
              return next;
            });
          }, 300);
          
          // Проверка правильности
          if (isCorrectNumber(newBoard, solution, row, col)) {
            newStatuses[row][col] = 'correct';
            playInputSound('correct', soundMuted);

            // Правильный ответ - небольшая анимация
            confetti({
              particleCount: 20,
              spread: 40,
              origin: { y: 0.6 },
              colors: ['#10b981']
            });
          } else {
            // Неправильный ответ
            newStatuses[row][col] = 'wrong';
            playInputSound('wrong', soundMuted);
            const newMistakes = mistakes + 1;
            setMistakes(newMistakes);
            
            // Проверка на проигрыш
            if (newMistakes >= MAX_MISTAKES) {
              setIsGameOver(true);
              setIsRunning(false);
            }
          }
        }
        
        setCurrentBoard(newBoard);
        setCellStatuses(newStatuses);
        setNotes(newNotes);
        
        // Проверка решения
        if (isBoardSolved(newBoard, solution)) {
          setIsSolved(true);
          setIsRunning(false);
          
          // Конфетти эффект
          const duration = 3000;
          const animationEnd = Date.now() + duration;
          const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

          function randomInRange(min: number, max: number) {
            return Math.random() * (max - min) + min;
          }

          const interval = setInterval(function() {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
              return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({
              ...defaults,
              particleCount,
              origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
            });
            confetti({
              ...defaults,
              particleCount,
              origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
            });
          }, 250);
        }
      }
    }
  };

  // Обработка клавиатуры
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '9') {
        if (!isRunning || isSolved || isGameOver) return;
        handleNumberInput(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        if (!isRunning || isSolved || isGameOver) return;
        if (selectedCell && inputMode === 'normal') {
          const [row, col] = selectedCell;
          const status = cellStatuses[row][col];
          if (status !== 'initial' && !(status === 'correct' && currentBoard[row][col] !== null)) {
            const newBoard = cloneBoard(currentBoard);
            const newStatuses = cellStatuses.map(r => [...r]);
            newBoard[row][col] = null;
            newStatuses[row][col] = 'neutral';
            setCurrentBoard(newBoard);
            setCellStatuses(newStatuses);
            playInputSound('erase', soundMuted);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedCell,
    currentBoard,
    cellStatuses,
    solution,
    inputMode,
    mistakes,
    isSolved,
    isGameOver,
    isRunning,
    soundMuted,
    handleNumberInput,
  ]);

  // Сброс игры
  const resetGame = () => {
    pausedByVisibilityRef.current = false;
    setCurrentBoard(cloneBoard(initialBoard));
    setSelectedCell(null);
    setTimer(0);
    setIsRunning(true);
    setIsSolved(false);
    setMistakes(0);
    setIsGameOver(false);
    setInputMode('normal');
    
    const statuses: CellStatus[][] = Array(9).fill(null).map((_, row) =>
      Array(9).fill(null).map((_, col) =>
        initialBoard[row][col] !== null ? 'initial' : 'neutral'
      )
    );
    setCellStatuses(statuses);
    
    const newNotes: Set<number>[][] = Array(9).fill(null).map(() =>
      Array(9).fill(null).map(() => new Set<number>())
    );
    setNotes(newNotes);
    setHighlightPeek(null);
  };

  // Второй шанс после проигрыша: обнуляем ошибки и продолжаем с того же места.
  const continueAfterGameOver = () => {
    setMistakes(0);
    setIsGameOver(false);
    setIsRunning(true);
  };

  // Подсказка: ставим верное значение в выбранную ячейку.
  const applyHint = () => {
    if (!selectedCell) {
      showNotice(t('selectCellForHint'));
      return;
    }

    const [row, col] = selectedCell;
    const status = cellStatuses[row][col];
    if (status === 'initial' || status === 'correct') return;

    const newBoard = cloneBoard(currentBoard);
    const newStatuses = cellStatuses.map(r => [...r]);
    const newNotes = notes.map(r => r.map(c => new Set(c)));

    newBoard[row][col] = solution[row][col];
    newStatuses[row][col] = 'correct';
    newNotes[row][col].clear();

    setCurrentBoard(newBoard);
    setCellStatuses(newStatuses);
    setNotes(newNotes);

    const solved = isBoardSolved(newBoard, solution);
    setIsSolved(solved);
    setIsRunning(!solved);
  };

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
              <button
                type="button"
                role="switch"
                aria-checked={highlightAssist}
                onClick={() => setHighlightAssist((v) => !v)}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
                  highlightAssist
                    ? 'border-sky-400 bg-sky-50 dark:border-sky-600 dark:bg-sky-950/40'
                    : 'border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-900/50'
                }`}
              >
                <span
                  className={`mt-0.5 inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                    highlightAssist ? 'bg-sky-600 dark:bg-sky-500' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      highlightAssist ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
                <span>
                  <span className="block font-semibold text-slate-900 dark:text-slate-100">{t('highlightAssist')}</span>
                  <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{t('highlightAssistDesc')}</span>
                </span>
              </button>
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
                  onClick={restoreSavedGame}
                  className={`${btnPrimary} w-full py-3.5 px-6 text-lg`}
                >
                  {t('continueGame')}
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
                  onClick={() => startNewGame(item.level)}
                  className={`${btnBase} w-full py-3.5 px-6 text-lg text-white ${item.color}`}
                >
                  {item.label}
                </motion.button>
              ))}
            </div>
          </motion.div>
          </div>
        </div>
        {settingsSheet}
      </>
    );
  }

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

            <div className={`px-3 py-2 md:px-4 ${chipSurface}`}>
              <div className="flex items-center gap-2">
                <XCircle className={`w-5 h-5 ${mistakes >= MAX_MISTAKES ? 'text-red-600' : 'text-red-500'}`} />
                <span
                  className={`font-semibold tabular-nums ${mistakes >= MAX_MISTAKES ? 'text-red-600' : 'text-slate-700 dark:text-slate-200'}`}
                >
                  {mistakes}/{MAX_MISTAKES}
                </span>
              </div>
            </div>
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
        className={`sudoku-board touch-manipulation mb-3 p-3 sm:mb-6 sm:p-4 md:p-6 lg:mb-0 ${cardSurface}`}
      >
        <div
          className="grid grid-cols-9 gap-0 touch-manipulation [-webkit-touch-callout:none]"
          onContextMenu={(e) => e.preventDefault()}
        >
          {currentBoard.map((row, rowIndex) => (
            row.map((cell, colIndex) => {
              const status = cellStatuses[rowIndex]?.[colIndex] || 'neutral';
              const isSelected = selectedCell?.[0] === rowIndex && selectedCell?.[1] === colIndex;
              const isAnimating = animatingCells.has(`${rowIndex}-${colIndex}`);
              const isRightBorder = (colIndex + 1) % 3 === 0 && colIndex !== 8;
              const isBottomBorder = (rowIndex + 1) % 3 === 0 && rowIndex !== 8;
              const cellNotes = notes[rowIndex]?.[colIndex] || new Set();
              const hasNotes = cellNotes.size > 0 && cell === null;

              const showPeek = highlightPeek !== null;
              const inCross =
                showPeek &&
                (rowIndex === highlightPeek.sourceRow || colIndex === highlightPeek.sourceCol);
              const matchDigit =
                showPeek && cell !== null && cell === highlightPeek.digit;

              let bgColor = 'bg-white dark:bg-slate-900';
              let textColor = 'text-gray-800 dark:text-slate-100';
              let cursor = 'cursor-pointer';
              
              if (status === 'initial') {
                bgColor = 'bg-gray-100 dark:bg-slate-700';
                textColor = 'text-gray-900 font-bold dark:text-slate-50';
                cursor = 'cursor-default';
              } else if (status === 'wrong' && cell !== null) {
                // Ошибка важнее подсветки фокуса — иначе синий «selected» перекрывал красный фон.
                bgColor = isSelected ? 'bg-red-100 dark:bg-red-950/55' : 'bg-red-50 dark:bg-red-950/40';
                textColor = 'text-red-600 font-semibold dark:text-red-400';
              } else if (status === 'correct' && cell !== null) {
                bgColor = 'bg-green-50 dark:bg-green-950/35';
                textColor = 'text-green-700 font-semibold dark:text-green-400';
                cursor = 'cursor-default';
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
                    ${isRightBorder ? 'border-r-2 border-gray-800 dark:border-slate-300' : 'border-r border-gray-300 dark:border-slate-600'}
                    ${isBottomBorder ? 'border-b-2 border-gray-800 dark:border-slate-300' : 'border-b border-gray-300 dark:border-slate-600'}
                    ${rowIndex === 0 ? 'border-t-2 border-gray-800 dark:border-slate-300' : ''}
                    ${colIndex === 0 ? 'border-l-2 border-gray-800 dark:border-slate-300' : ''}
                    ${colIndex === 8 ? 'border-r-2 border-gray-800 dark:border-slate-300' : ''}
                    ${rowIndex === 8 ? 'border-b-2 border-gray-800 dark:border-slate-300' : ''}
                  `}
                >
                  {showPeek && (inCross || matchDigit) && (
                    <span
                      className={`pointer-events-none absolute inset-0 z-0 ${
                        matchDigit
                          ? 'bg-amber-400/40 dark:bg-amber-500/25'
                          : 'bg-sky-400/28 dark:bg-sky-500/18'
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
                    <div className="relative z-[1] grid grid-cols-3 gap-0 w-full h-full select-none text-[7px] sm:text-[8px] md:text-[10px] text-gray-400 dark:text-slate-500 p-0.5">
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
      </motion.div>
      </div>

      <div className="sudoku-panel flex w-full flex-col items-center lg:mx-0 lg:w-80 lg:shrink-0 lg:items-stretch lg:gap-4">
      {/* Переключатель режима */}
      <div className={`sudoku-mode mb-4 flex gap-1 p-1 lg:mb-0 lg:w-full ${chipSurface}`}>
        <button
          type="button"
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
              onClick={() => handleNumberInput(num)}
              className="sudoku-key touch-manipulation select-none flex h-12 w-12 min-h-12 min-w-12 items-center justify-center rounded-lg border border-transparent text-2xl font-bold text-slate-800 transition-colors hover:border-slate-200 hover:bg-slate-50 active:bg-slate-100 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:active:bg-slate-600"
            >
              {num}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Кнопки управления */}
      <div className="sudoku-actions flex flex-wrap justify-center gap-3 lg:w-full">
        <motion.button
          type="button"
          data-testid="hint"
          whileTap={{ scale: 0.98 }}
          onClick={applyHint}
          className={`${btnPrimary} px-5 py-3`}
        >
          <Lightbulb className="h-5 w-5 shrink-0" />
          {t('hint')}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={resetGame}
          className={`${btnSecondary} px-5 py-3`}
        >
          <RotateCcw className="h-5 w-5 shrink-0 text-slate-600 dark:text-slate-300" />
          {t('reset')}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setHighlightPeek(null);
            setDifficulty(null);
            setIsSolved(false);
            setIsRunning(false);
            setIsGameOver(false);
          }}
          className={`${btnSecondary} px-5 py-3`}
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
            onClick={() => {
              setHighlightPeek(null);
              setDifficulty(null);
            }}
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
                {t('mistakes')}: <span className="font-semibold text-red-600">{mistakes}</span>
              </p>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setHighlightPeek(null);
                  setDifficulty(null);
                }}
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
                  onClick={() => {
                    setHighlightPeek(null);
                    setDifficulty(null);
                    setIsGameOver(false);
                    setIsRunning(false);
                  }}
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
    </>
  );
}
