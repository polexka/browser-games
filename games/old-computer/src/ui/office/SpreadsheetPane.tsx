import { memo, useCallback, useMemo } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { useGameStore } from '../../store/useGameStore'

const COLS = 5
const ROWS = 10

function idx(c: number, r: number) {
  return r * COLS + c
}

export const SpreadsheetPane = memo(function SpreadsheetPane() {
  const { t } = useI18n()
  const cells = useGameStore((s) => s.officeSpreadsheetCells)
  const setCell = useGameStore((s) => s.setOfficeSpreadsheetCell)

  const grid = useMemo(() => {
    const out: string[] = []
    for (let i = 0; i < COLS * ROWS; i++) out.push(cells[i] ?? '')
    return out
  }, [cells])

  const onChange = useCallback(
    (i: number, v: string) => {
      setCell(i, v)
    },
    [setCell],
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-1 p-1">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-100 px-1 py-0.5 text-[10px] text-slate-600">
        <span className="rounded border border-slate-300 bg-white px-1.5 py-0.5">fx</span>
        <span className="ml-auto">{t('office.sheetToolbar')}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead>
            <tr>
              <th className="border border-slate-200 bg-slate-100 px-1 py-0.5 font-normal text-slate-500" />
              {Array.from({ length: COLS }, (_, c) => (
                <th
                  key={c}
                  className="border border-slate-200 bg-slate-100 px-1 py-0.5 font-semibold text-slate-700"
                >
                  {String.fromCharCode(65 + c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: ROWS }, (_, r) => (
              <tr key={r}>
                <td className="border border-slate-200 bg-slate-50 px-1 py-0 text-center text-slate-500">{r + 1}</td>
                {Array.from({ length: COLS }, (_, c) => {
                  const i = idx(c, r)
                  return (
                    <td key={c} className="border border-slate-200 p-0">
                      <input
                        value={grid[i]}
                        onChange={(e) => onChange(i, e.target.value)}
                        className="w-full min-w-[52px] bg-white px-1 py-0.5 font-[Tahoma] outline-none focus:bg-amber-50/50"
                        spellCheck={false}
                      />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
})
