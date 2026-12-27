import { useEffect } from 'react'
import { DesktopScene } from '../scenes/DesktopScene'
import { ThemeSync } from '../ui/ThemeSync'
import { AppProviders } from './providers'
import { I18nProvider } from '../i18n/I18nProvider'

export default function App() {
  useEffect(() => {
    document.body.classList.add('cursor-none')
    return () => document.body.classList.remove('cursor-none')
  }, [])

  useEffect(() => {
    const onCtx = (e: MouseEvent) => e.preventDefault()
    const root = document.getElementById('root')
    root?.addEventListener('contextmenu', onCtx)
    return () => root?.removeEventListener('contextmenu', onCtx)
  }, [])

  return (
    <AppProviders>
      <I18nProvider>
        <ThemeSync />
        <div className="h-[100dvh] w-full">
          <DesktopScene />
        </div>
      </I18nProvider>
    </AppProviders>
  )
}
