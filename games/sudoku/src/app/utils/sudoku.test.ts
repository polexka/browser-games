import { describe, expect, it } from 'vitest';
import { translations } from './i18n';
import {
  cellStatus,
  completedDigits,
  emptyNotes,
  eraseCell,
  moveSelection,
  parseBestTimes,
  parseSavedGame,
  placeDigit,
  toggleNote,
  undoMove,
  updateBestTimes,
  type Grid,
} from './game-logic';
import { rateTier } from './sudoku-solver';
import {
  fallbackPuzzle,
  generatePuzzle,
  rateBoard,
  TIER_BY_DIFFICULTY,
  type Board,
  type Difficulty,
} from './sudoku-utils';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

/** Независимый от решателя перебор: число решений, но не больше двух. */
function countSolutions(board: Board): number {
  const cells = board.map((row) => [...row]);
  const options = (r: number, c: number) =>
    [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) =>
      cells.every((_, i) => {
        const br = Math.floor(r / 3) * 3 + Math.floor(i / 3);
        const bc = Math.floor(c / 3) * 3 + (i % 3);
        return cells[r][i] !== d && cells[i][c] !== d && cells[br][bc] !== d;
      }),
    );
  let found = 0;
  const solve = () => {
    let best: { r: number; c: number; digits: number[] } | null = null;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (cells[r][c] !== null) continue;
        const digits = options(r, c);
        if (!best || digits.length < best.digits.length) best = { r, c, digits };
      }
    }
    if (!best) {
      found++;
      return;
    }
    for (const digit of best.digits) {
      cells[best.r][best.c] = digit;
      solve();
      if (found >= 2) break;
    }
    cells[best.r][best.c] = null;
  };
  solve();
  return found;
}

describe('генерация', () => {
  it.each(DIFFICULTIES)('%s: нужны приёмы именно этого уровня, решение одно', (difficulty) => {
    for (let i = 0; i < 15; i++) {
      const { puzzle, solution } = generatePuzzle(difficulty);
      expect(rateBoard(puzzle)).toBe(TIER_BY_DIFFICULTY[difficulty]);
      expect(countSolutions(puzzle)).toBe(1);
      puzzle.forEach((row, r) => row.forEach((cell, c) => cell && expect(cell).toBe(solution[r][c])));
    }
  });

  it.each(DIFFICULTIES)('%s: запасная доска того же уровня', (difficulty) => {
    const { puzzle, solution } = generatePuzzle(difficulty, 0);
    expect(rateBoard(puzzle)).toBe(TIER_BY_DIFFICULTY[difficulty]);
    expect(countSolutions(puzzle)).toBe(1);
    expect(rateBoard(solution)).toBe(1);
    puzzle.forEach((row, r) => row.forEach((cell, c) => cell && expect(cell).toBe(solution[r][c])));
    expect(fallbackPuzzle(difficulty).puzzle).not.toEqual(puzzle);
  });

  it('не решает доску, которой мало логики', () => {
    expect(rateTier(new Array(81).fill(0))).toBeNull();
    // «Escargot» — известная доска, где без перебора не обойтись.
    const hard = '100007090030020008009600500005300900010080002600004000300000010040000007007000300';
    expect(rateTier([...hard].map(Number))).toBeNull();
  });
});

const emptyGrid = (): Grid => ({
  board: Array.from({ length: 9 }, () => Array(9).fill(null)),
  notes: emptyNotes(),
  history: [],
});

describe('ходы', () => {
  it('цифра уходит из заметок строки, столбца и квадрата, отмена всё возвращает', () => {
    let grid = emptyGrid();
    for (const cell of [[0, 8], [8, 0], [1, 1], [5, 5], [0, 0]] as [number, number][]) {
      grid = toggleNote(toggleNote(grid, cell, 5), cell, 7);
    }
    const before = grid;
    grid = placeDigit(grid, [0, 0], 5);
    expect([...grid.notes[0][8]]).toEqual([7]);
    expect([...grid.notes[8][0]]).toEqual([7]);
    expect([...grid.notes[1][1]]).toEqual([7]);
    expect([...grid.notes[5][5]]).toEqual([5, 7]);
    expect(grid.notes[0][0].size).toBe(0);

    grid = undoMove(grid);
    expect(grid).toEqual(before);
  });

  it('отменяет стирание и заметки по одному шагу', () => {
    let grid = toggleNote(emptyGrid(), [2, 2], 4);
    grid = eraseCell(grid, [2, 2]);
    grid = undoMove(grid);
    expect([...grid.notes[2][2]]).toEqual([4]);
    grid = undoMove(grid);
    expect(grid).toEqual(emptyGrid());
    expect(undoMove(grid)).toBe(grid);
  });

  it('не пишет заметки под цифрой и не засоряет историю пустыми ходами', () => {
    const grid = placeDigit(emptyGrid(), [0, 0], 5);
    expect(toggleNote(grid, [0, 0], 3)).toBe(grid);
    expect(eraseCell(grid, [1, 1])).toBe(grid);
  });

  it('стрелки ходят по кругу', () => {
    expect(moveSelection(null, 'ArrowUp')).toEqual([4, 4]);
    expect(moveSelection([0, 8], 'ArrowRight')).toEqual([0, 0]);
    expect(moveSelection([0, 8], 'ArrowUp')).toEqual([8, 8]);
    expect(moveSelection([0, 8], 'a')).toBeNull();
  });
});

describe('проверка цифр', () => {
  const { puzzle, solution } = fallbackPuzzle('easy');

  it('без мгновенной проверки цифры не оцениваются', () => {
    const [row, col] = [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .flatMap((r) => puzzle[r].map((cell, c) => [cell, r, c] as const))
      .filter(([cell]) => cell === null)[0]
      .slice(1) as [number, number];
    const right = placeDigit({ ...emptyGrid(), board: puzzle }, [row, col], solution[row][col]!).board;
    const wrong = placeDigit({ ...emptyGrid(), board: puzzle }, [row, col], (solution[row][col]! % 9) + 1).board;
    expect(cellStatus(right, puzzle, solution, row, col, true)).toBe('correct');
    expect(cellStatus(wrong, puzzle, solution, row, col, true)).toBe('wrong');
    expect(cellStatus(right, puzzle, solution, row, col, false)).toBe('neutral');
    expect(cellStatus(wrong, puzzle, solution, row, col, false)).toBe('neutral');
  });

  it('готовые цифры: неверные не считаются только при проверке', () => {
    const board = solution.map((row) => [...row]);
    expect(completedDigits(board, solution, true).size).toBe(9);
    const digit = board[0][0]!;
    board[0][0] = (digit % 9) + 1;
    expect(completedDigits(board, solution, true).has(digit)).toBe(false);
    board[0][0] = null;
    expect(completedDigits(board, solution, false).size).toBe(8);
  });
});

describe('сохранение и рекорды', () => {
  const { puzzle, solution } = fallbackPuzzle('hard');
  const old = {
    difficulty: 'hard',
    solution,
    currentBoard: puzzle,
    initialBoard: puzzle,
    selectedCell: [1, 2],
    timer: 75,
    isRunning: true,
    isSolved: false,
    cellStatuses: puzzle.map((row) => row.map((cell) => (cell ? 'initial' : 'neutral'))),
    mistakes: 1,
    isGameOver: false,
    inputMode: 'notes',
    notes: puzzle.map((row) => row.map(() => [1, 2])),
  };

  it('читает старое сохранение', () => {
    expect(parseSavedGame(JSON.stringify(old))).toMatchObject({
      timer: 75,
      mistakes: 1,
      hints: 0,
      history: [],
      inputMode: 'notes',
      selectedCell: [1, 2],
      currentBoard: puzzle,
    });
  });

  it('отбрасывает решённые и испорченные сохранения', () => {
    expect(parseSavedGame(JSON.stringify({ ...old, isSolved: true }))).toBeNull();
    expect(parseSavedGame(JSON.stringify({ ...old, currentBoard: solution }))).toBeNull();
    expect(parseSavedGame(JSON.stringify({ ...old, solution: [] }))).toBeNull();
    expect(parseSavedGame('{')).toBeNull();
    expect(parseSavedGame('null')).toBeNull();
    expect(parseSavedGame(null)).toBeNull();
  });

  it('рекорд — только лучшее время без подсказок', () => {
    expect(updateBestTimes({}, 'easy', 90, 0)).toEqual({ easy: 90 });
    expect(updateBestTimes({}, 'easy', 90, 1)).toBeNull();
    expect(updateBestTimes({ easy: 80 }, 'easy', 90, 0)).toBeNull();
    expect(updateBestTimes({ easy: 100, hard: 5 }, 'easy', 90, 0)).toEqual({ easy: 90, hard: 5 });
    expect(parseBestTimes('{"easy":90,"hard":"x","foo":1}')).toEqual({ easy: 90 });
    expect(parseBestTimes('oops')).toEqual({});
  });
});

it('переводы совпадают по ключам', () => {
  expect(Object.keys(translations.en).sort()).toEqual(Object.keys(translations.ru).sort());
});
