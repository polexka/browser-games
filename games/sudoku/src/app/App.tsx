import { SudokuGame } from './components/SudokuGame';

export default function App() {
  return (
    <div className="flex h-dvh max-h-dvh min-h-0 w-full flex-1 flex-col overflow-hidden touch-manipulation select-none">
      <SudokuGame />
    </div>
  );
}