// Правила партии без React: ввод, заметки, отмена, подсказки, сохранение и рекорды.

import { cloneBoard, isBoardSolved, type Board, type Cell, type Difficulty } from './sudoku-utils';

export type CellStatus = 'initial' | 'correct' | 'wrong' | 'neutral';
export type InputMode = 'normal' | 'notes';
export type Notes = Set<number>[][];
export type Position = [number, number];

/** Клетка до хода: этого достаточно, чтобы его отменить. */
type CellBefore = { row: number; col: number; value: Cell; notes: number[] };
export type Move = CellBefore[];

export type Grid = { board: Board; notes: Notes; history: Move[] };

const HISTORY_LIMIT = 200;

export function emptyNotes(): Notes {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set<number>()));
}

/** При выключенной проверке введённые цифры никак не оцениваются. */
export function cellStatus(
  board: Board,
  initialBoard: Board,
  solution: Board,
  row: number,
  col: number,
  instantCheck: boolean,
): CellStatus {
  if (initialBoard[row][col] !== null) return 'initial';
  if (board[row][col] === null || !instantCheck) return 'neutral';
  return board[row][col] === solution[row][col] ? 'correct' : 'wrong';
}

export function arePeers(a: Position, b: Position): boolean {
  return (
    a[0] === b[0] ||
    a[1] === b[1] ||
    (Math.floor(a[0] / 3) === Math.floor(b[0] / 3) && Math.floor(a[1] / 3) === Math.floor(b[1] / 3))
  );
}

function applyChanges(grid: Grid, changes: CellBefore[]): Grid {
  if (changes.length === 0) return grid;
  const board = cloneBoard(grid.board);
  const notes = grid.notes.map((row) => [...row]);
  const before: Move = changes.map(({ row, col }) => ({
    row,
    col,
    value: board[row][col],
    notes: [...notes[row][col]],
  }));
  for (const change of changes) {
    board[change.row][change.col] = change.value;
    notes[change.row][change.col] = new Set(change.notes);
  }
  return { board, notes, history: [...grid.history, before].slice(-HISTORY_LIMIT) };
}

/** Ставит цифру и убирает её из заметок той же строки, столбца и квадрата. */
export function placeDigit(grid: Grid, [row, col]: Position, digit: number): Grid {
  const changes: CellBefore[] = [{ row, col, value: digit, notes: [] }];
  grid.notes.forEach((cells, r) =>
    cells.forEach((cell, c) => {
      if ((r === row && c === col) || !cell.has(digit) || !arePeers([r, c], [row, col])) return;
      changes.push({ row: r, col: c, value: grid.board[r][c], notes: [...cell].filter((n) => n !== digit) });
    }),
  );
  return applyChanges(grid, changes);
}

export function eraseCell(grid: Grid, [row, col]: Position): Grid {
  if (grid.board[row][col] === null && grid.notes[row][col].size === 0) return grid;
  return applyChanges(grid, [{ row, col, value: null, notes: [] }]);
}

/** Заметка в клетке с цифрой не видна, поэтому там ничего не меняем. */
export function toggleNote(grid: Grid, [row, col]: Position, digit: number): Grid {
  if (grid.board[row][col] !== null) return grid;
  const notes = grid.notes[row][col];
  const next = notes.has(digit) ? [...notes].filter((n) => n !== digit) : [...notes, digit];
  return applyChanges(grid, [{ row, col, value: null, notes: next }]);
}

export function undoMove(grid: Grid): Grid {
  const move = grid.history[grid.history.length - 1];
  if (!move) return grid;
  return { ...applyChanges(grid, move), history: grid.history.slice(0, -1) };
}

export function isBoardFull(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== null));
}

/** Цифры, которые больше ставить некуда. При проверке неверные клетки не считаются. */
export function completedDigits(board: Board, solution: Board, instantCheck: boolean): Set<number> {
  const counts = new Array<number>(10).fill(0);
  board.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell !== null && (!instantCheck || cell === solution[r][c])) counts[cell]++;
    }),
  );
  return new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => counts[digit] >= 9));
}

const ARROWS: Record<string, Position> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/** Новая позиция после стрелки; null — это не стрелка. С края переходим на противоположный. */
export function moveSelection(selected: Position | null, key: string): Position | null {
  const step = ARROWS[key];
  if (!step) return null;
  if (!selected) return [4, 4];
  return [(selected[0] + step[0] + 9) % 9, (selected[1] + step[1] + 9) % 9];
}

// ---- Сохранение ----

export type SavedGame = {
  difficulty: Difficulty;
  solution: Board;
  currentBoard: Board;
  initialBoard: Board;
  selectedCell: Position | null;
  timer: number;
  mistakes: number;
  hints: number;
  isGameOver: boolean;
  inputMode: InputMode;
  notes: number[][][];
  history: Move[];
};

export function serializeNotes(notes: Notes): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]));
}

export function deserializeNotes(notes: number[][][]): Notes {
  return notes.map((row) => row.map((cell) => new Set(cell)));
}

const isDifficulty = (value: unknown): value is Difficulty =>
  value === 'easy' || value === 'medium' || value === 'hard';

const isGrid = (value: unknown, isCell: (cell: unknown) => boolean): boolean =>
  Array.isArray(value) &&
  value.length === 9 &&
  value.every((row) => Array.isArray(row) && row.length === 9 && row.every(isCell));

const isDigit = (cell: unknown) => Number.isInteger(cell) && (cell as number) >= 1 && (cell as number) <= 9;
const isCellValue = (cell: unknown) => cell === null || isDigit(cell);
const count = (value: unknown) => (typeof value === 'number' && value >= 0 ? Math.floor(value) : 0);

/** Читает сохранение, в том числе старое — без подсказок и истории. Решённая партия не продолжается. */
export function parseSavedGame(raw: string | null): SavedGame | null {
  if (!raw) return null;
  let data: Partial<SavedGame> & { isSolved?: boolean };
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || !isDifficulty(data.difficulty) || data.isSolved) return null;
  const { solution, currentBoard, initialBoard, selectedCell } = data;
  if (!isGrid(solution, isDigit) || !isGrid(currentBoard, isCellValue) || !isGrid(initialBoard, isCellValue)) {
    return null;
  }
  if (isBoardSolved(currentBoard!, solution!)) return null;

  return {
    difficulty: data.difficulty,
    solution: solution!,
    currentBoard: currentBoard!,
    initialBoard: initialBoard!,
    selectedCell:
      Array.isArray(selectedCell) && selectedCell.length === 2 && selectedCell.every((n) => n >= 0 && n < 9)
        ? selectedCell
        : null,
    timer: count(data.timer),
    mistakes: count(data.mistakes),
    hints: count(data.hints),
    isGameOver: data.isGameOver === true,
    inputMode: data.inputMode === 'notes' ? 'notes' : 'normal',
    notes: isGrid(data.notes, Array.isArray) ? data.notes! : serializeNotes(emptyNotes()),
    history: Array.isArray(data.history) ? data.history : [],
  };
}

// ---- Рекорды ----

export type BestTimes = Partial<Record<Difficulty, number>>;

export function parseBestTimes(raw: string | null): BestTimes {
  const result: BestTimes = {};
  try {
    const data = JSON.parse(raw ?? '{}') as Record<string, unknown> | null;
    for (const [key, value] of Object.entries(data ?? {})) {
      if (isDifficulty(key) && typeof value === 'number' && value > 0) result[key] = value;
    }
  } catch {
    /* повреждённая запись — считаем, что рекордов нет */
  }
  return result;
}

/** Новые рекорды или null, если результат их не меняет. Партия с подсказками рекордом не бывает. */
export function updateBestTimes(
  best: BestTimes,
  difficulty: Difficulty,
  seconds: number,
  hints: number,
): BestTimes | null {
  const previous = best[difficulty];
  if (hints > 0 || (previous !== undefined && previous <= seconds)) return null;
  return { ...best, [difficulty]: seconds };
}

export function formatTime(seconds: number): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}
