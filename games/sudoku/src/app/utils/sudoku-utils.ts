// Утилиты для генерации и валидации судоку

import { rateTier, type Tier } from './sudoku-solver';

export type Cell = number | null;
export type Board = Cell[][];
export type Difficulty = 'easy' | 'medium' | 'hard';

// Проверяет валидность числа в позиции
function isValidMove(board: Board, row: number, col: number, num: number): boolean {
  // Проверка строки
  for (let x = 0; x < 9; x++) {
    if (board[row][x] === num) return false;
  }

  // Проверка колонки
  for (let x = 0; x < 9; x++) {
    if (board[x][col] === num) return false;
  }

  // Проверка 3x3 квадрата
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[startRow + i][startCol + j] === num) return false;
    }
  }

  return true;
}

// Решает судоку с помощью backtracking
function solveSudoku(board: Board): boolean {
  const emptyCell = findEmptyCell(board);
  
  if (!emptyCell) {
    return true; // Доска решена
  }
  
  const [row, col] = emptyCell;
  const numbers = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  
  for (const num of numbers) {
    if (isValidMove(board, row, col, num)) {
      board[row][col] = num;
      
      if (solveSudoku(board)) {
        return true;
      }
      
      board[row][col] = null;
    }
  }
  
  return false;
}

// Находит первую пустую ячейку
function findEmptyCell(board: Board): [number, number] | null {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === null) {
        return [row, col];
      }
    }
  }
  return null;
}

// Перемешивает массив
function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
}

// Создает полное решенное судоку
function generateSolvedBoard(): Board {
  const board: Board = Array(9).fill(null).map(() => Array(9).fill(null));
  
  // Заполняем первую строку случайными числами
  const firstRow = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (let i = 0; i < 9; i++) {
    board[0][i] = firstRow[i];
  }
  
  // Решаем остальное
  solveSudoku(board);
  return board;
}

/** Приёмы, без которых не решить доску каждого уровня. */
export const TIER_BY_DIFFICULTY: Record<Difficulty, Tier> = { easy: 1, medium: 2, hard: 3 };

// Больше стольких клеток не убираем: лёгкий уровень остаётся заполненным, остальные — почти до предела.
const MAX_REMOVED: Record<Difficulty, number> = { easy: 35, medium: 48, hard: 57 };

/** Уровень приёмов, необходимый для решения доски; null — наших приёмов не хватает. */
export function rateBoard(board: Board): Tier | null {
  return rateTier(board.flat().map((cell) => cell ?? 0));
}

// Убирает клетки, пока доска решается приёмами нужного уровня (а значит, решение единственное).
function digPuzzle(solution: Board, difficulty: Difficulty): Board | null {
  const tier = TIER_BY_DIFFICULTY[difficulty];
  const cells = solution.flat().map((cell) => cell ?? 0);
  let removed = 0;

  for (const index of shuffleArray(cells.map((_, i) => i))) {
    if (removed >= MAX_REMOVED[difficulty]) break;
    const backup = cells[index];
    cells[index] = 0;
    if (rateTier(cells, tier) === null) cells[index] = backup;
    else removed++;
  }

  return rateTier(cells, tier) === tier ? toBoard(cells) : null;
}

function toBoard(cells: ArrayLike<number>): Board {
  return Array.from({ length: 9 }, (_, row) =>
    Array.from({ length: 9 }, (_, col) => cells[row * 9 + col] || null),
  );
}

// Пары «доска, решение».
const FALLBACKS: Record<Difficulty, [string, string]> = {
  easy: [
    '900000650000758039532160000069485000050637940840020560407500306306004010185376490',
    '978243651614758239532169874769485123251637948843921567497512386326894715185376492',
  ],
  medium: [
    '000302000100000050607005002200014000050900008700053409072000600500600200001400780',
    '845362917129748356637195842296814573453976128718253469972581634584637291361429785',
  ],
  hard: [
    '206000800000400000700090040010306500000000000600870000050040300004010050060003094',
    '246135879598467123731298645419326587873951462625874931957642318384719256162583794',
  ],
};

/**
 * Готовая доска нужного уровня на случай, если генерация не уложилась во время.
 * Перестановка цифр, строк и столбцов внутри троек и самих троек сложность не меняет.
 */
export function fallbackPuzzle(difficulty: Difficulty): { puzzle: Board; solution: Board } {
  const digits = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const lines = () => shuffleArray([0, 1, 2]).flatMap((band) => shuffleArray([0, 1, 2]).map((i) => band * 3 + i));
  const rows = lines();
  const cols = lines();
  const transform = (source: string): Board =>
    rows.map((row) => cols.map((col) => {
      const digit = Number(source[row * 9 + col]);
      return digit ? digits[digit - 1] : null;
    }));
  const [puzzle, solution] = FALLBACKS[difficulty];
  return { puzzle: transform(puzzle), solution: transform(solution) };
}

const GENERATION_BUDGET_MS = 1500;

/** Генерирует доску, для которой нужны приёмы выбранного уровня и достаточно их же. */
export function generatePuzzle(
  difficulty: Difficulty,
  budgetMs = GENERATION_BUDGET_MS,
): { puzzle: Board; solution: Board } {
  const deadline = Date.now() + budgetMs;
  while (Date.now() < deadline) {
    const solution = generateSolvedBoard();
    const puzzle = digPuzzle(solution, difficulty);
    if (puzzle) return { puzzle, solution };
  }
  return fallbackPuzzle(difficulty);
}

// Проверяет, решена ли доска полностью и правильно
export function isBoardSolved(board: Board, solution: Board): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] !== solution[row][col]) return false;
    }
  }
  return true;
}

// Клонирует доску
export function cloneBoard(board: Board): Board {
  return board.map(row => [...row]);
}
