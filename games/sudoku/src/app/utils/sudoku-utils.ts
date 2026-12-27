// Утилиты для генерации и валидации судоку

export type Cell = number | null;
export type Board = Cell[][];
export type Difficulty = 'easy' | 'medium' | 'hard';

// Проверяет валидность числа в позиции
export function isValidMove(board: Board, row: number, col: number, num: number): boolean {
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

// Подсчитывает количество решений (максимум до 2)
function countSolutions(board: Board, limit: number = 2): number {
  const boardCopy = cloneBoard(board);
  let count = 0;
  
  function solve(): boolean {
    if (count >= limit) return true;
    
    const emptyCell = findEmptyCell(boardCopy);
    if (!emptyCell) {
      count++;
      return count >= limit;
    }
    
    const [row, col] = emptyCell;
    
    for (let num = 1; num <= 9; num++) {
      if (isValidMove(boardCopy, row, col, num)) {
        boardCopy[row][col] = num;
        
        if (solve()) return true;
        
        boardCopy[row][col] = null;
      }
    }
    
    return false;
  }
  
  solve();
  return count;
}

// Генерирует игровую доску с удаленными ячейками (гарантированно решаемую)
export function generatePuzzle(difficulty: Difficulty): { puzzle: Board; solution: Board } {
  const solution = generateSolvedBoard();
  const puzzle = cloneBoard(solution);
  
  // Определяем количество ячеек для удаления
  const cellsToRemove = {
    easy: 35,
    medium: 45,
    hard: 55
  }[difficulty];
  
  // Создаем список всех позиций и перемешиваем
  const positions: [number, number][] = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      positions.push([row, col]);
    }
  }
  const shuffledPositions = shuffleArray(positions);
  
  let removed = 0;
  
  for (const [row, col] of shuffledPositions) {
    if (removed >= cellsToRemove) break;
    
    const backup = puzzle[row][col];
    puzzle[row][col] = null;
    
    // Проверяем, что у судоку все еще одно уникальное решение
    const solutions = countSolutions(puzzle, 2);
    
    if (solutions === 1) {
      removed++;
    } else {
      // Возвращаем значение обратно
      puzzle[row][col] = backup;
    }
  }
  
  return { puzzle, solution };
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

// Проверяет конфликты для текущей ячейки
export function hasConflict(board: Board, row: number, col: number): boolean {
  const num = board[row][col];
  if (num === null) return false;
  
  // Временно удаляем число для проверки
  board[row][col] = null;
  const valid = isValidMove(board, row, col, num);
  board[row][col] = num;
  
  return !valid;
}

// Проверяет, правильное ли число в ячейке относительно решения
export function isCorrectNumber(board: Board, solution: Board, row: number, col: number): boolean {
  const num = board[row][col];
  if (num === null) return false;
  return num === solution[row][col];
}

// Клонирует доску
export function cloneBoard(board: Board): Board {
  return board.map(row => [...row]);
}