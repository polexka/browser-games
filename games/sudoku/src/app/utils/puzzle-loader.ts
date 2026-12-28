import { fallbackPuzzle, generatePuzzle, type Board, type Difficulty } from './sudoku-utils';

type Puzzle = { puzzle: Board; solution: Board };

// Генерация сама укладывается в 1,5 с; дольше ждём только загрузку воркера.
const WORKER_TIMEOUT_MS = 4000;

/** Генерирует доску в воркере, чтобы не замораживать экран. Без воркера считает на месте. */
export function loadPuzzle(difficulty: Difficulty): Promise<Puzzle> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./puzzle-worker.ts', import.meta.url), { type: 'module' });
    } catch {
      resolve(generatePuzzle(difficulty, 300));
      return;
    }
    const finish = (puzzle: Puzzle) => {
      window.clearTimeout(timeout);
      worker.terminate();
      resolve(puzzle);
    };
    const timeout = window.setTimeout(() => finish(fallbackPuzzle(difficulty)), WORKER_TIMEOUT_MS);
    worker.onmessage = (event: MessageEvent<Puzzle>) => finish(event.data);
    worker.onerror = () => finish(generatePuzzle(difficulty, 300));
    worker.postMessage(difficulty);
  });
}
