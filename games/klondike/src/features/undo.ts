import type { RootSession } from "../core/rootSession";
import { cloneRootSession } from "../core/rootSession";

const stack: RootSession[] = [];

export function pushUndoSnapshot(session: RootSession): void {
  stack.push(cloneRootSession(session));
}

export function popUndo(): RootSession | null {
  return stack.pop() ?? null;
}

export function clearUndoStack(): void {
  stack.length = 0;
}

export function undoStackSize(): number {
  return stack.length;
}
