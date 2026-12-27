import { memo, useCallback } from 'react'
import { useI18n } from '../i18n/useI18n'
import { useGameStore, type ThemeId } from '../store/useGameStore'

const THEME_IDS: ThemeId[] = ['xp', 'olive', 'night', 'paper']

export const SettingsPanel = memo(function SettingsPanel() {
  const { dict, locale, setLocale } = useI18n()
  const themeId = useGameStore((s) => s.themeId)
  const setThemeId = useGameStore((s) => s.setThemeId)
  const cursedUi = useGameStore((s) => s.cursedUi)
  const setCursedUi = useGameStore((s) => s.setCursedUi)

  const onPick = useCallback(
    (id: ThemeId) => {
      setThemeId(id)
    },
    [setThemeId],
  )

  const themeMeta = (id: ThemeId) => {
    switch (id) {
      case 'xp':
        return { label: dict.themes.xp, hint: dict.themes.xpHint }
      case 'olive':
        return { label: dict.themes.olive, hint: dict.themes.oliveHint }
      case 'night':
        return { label: dict.themes.night, hint: dict.themes.nightHint }
      case 'paper':
        return { label: dict.themes.paper, hint: dict.themes.paperHint }
      default:
        return { label: id, hint: '' }
    }
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-auto p-3 text-[12px] text-slate-800">
      <p className="leading-snug text-slate-700">{dict.settings.intro}</p>
      <div>
        <div className="mb-2 text-[11px] font-bold text-slate-600">{dict.settings.lang}</div>
        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-2 rounded border border-slate-300/80 bg-white/80 px-2 py-1 shadow-sm">
            <input
              type="radio"
              name="ui-lang"
              checked={locale === 'ru'}
              onChange={() => setLocale('ru')}
            />
            <span>{dict.settings.langRu}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 rounded border border-slate-300/80 bg-white/80 px-2 py-1 shadow-sm">
            <input
              type="radio"
              name="ui-lang"
              checked={locale === 'en'}
              onChange={() => setLocale('en')}
            />
            <span>{dict.settings.langEn}</span>
          </label>
        </div>
      </div>
      <div>
        <div className="mb-2 text-[11px] font-bold text-slate-600">{dict.settings.theme}</div>
        <div className="grid gap-2">
          {THEME_IDS.map((id) => {
            const { label, hint } = themeMeta(id)
            return (
              <label
                key={id}
                className="flex cursor-pointer items-start gap-2 rounded border border-slate-300/80 bg-white/80 p-2 shadow-sm"
              >
                <input
                  type="radio"
                  name="desk-theme"
                  checked={themeId === id}
                  onChange={() => onPick(id)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-semibold">{label}</span>
                  <span className="block text-[10px] text-slate-500">{hint}</span>
                </span>
              </label>
            )
          })}
        </div>
      </div>
      <div className="rounded border border-rose-200/90 bg-rose-50/80 p-2">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={cursedUi} onChange={(e) => setCursedUi(e.target.checked)} />
          <span>
            <span className="font-bold text-rose-900">{dict.settings.cursedTitle}</span>
            <span className="block text-[10px] leading-snug text-rose-800/90">{dict.settings.cursedHint}</span>
          </span>
        </label>
      </div>
    </div>
  )
})
