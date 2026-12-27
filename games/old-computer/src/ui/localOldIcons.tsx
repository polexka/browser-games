import type { CSSProperties, FC } from 'react'

/** Совместимо с `react-old-icons` / `OldIconProps`, но `src` — локальные файлы в `public/icons/`. */
export type LocalOldIconProps = {
  size?: number | string
  className?: string
  style?: CSSProperties
  alt?: string
}

function iconSrc(fileBase: string): string {
  const base = import.meta.env.BASE_URL
  const prefix = base.endsWith('/') ? base : `${base}/`
  return `${prefix}icons/${encodeURIComponent(fileBase)}.svg`
}

function createLocalIcon(fileBase: string): FC<LocalOldIconProps> {
  return function LocalOldIcon({ size = 24, className = '', style, alt }) {
    const imgStyle: CSSProperties = {
      width: size,
      height: size,
      display: 'inline-block',
      ...style,
    }
    return (
      <img
        src={iconSrc(fileBase)}
        alt={alt ?? ''}
        className={className}
        style={imgStyle}
        decoding="async"
        loading="lazy"
      />
    )
  }
}

export const TerminalIcon = createLocalIcon('terminal')
export const NotepadIcon = createLocalIcon('notepad')
export const GamesIcon = createLocalIcon('games')
export const FolderIcon = createLocalIcon('folder')
export const MusicIcon = createLocalIcon('music')
export const SettingsIcon = createLocalIcon('settings')
export const FolderOpenIcon = createLocalIcon('folder-open')
export const MailIcon = createLocalIcon('mail')
export const DocumentIcon = createLocalIcon('document')
export const PaintIcon = createLocalIcon('paint')
export const TrashFullIcon = createLocalIcon('trash-full')
export const TrashIcon = createLocalIcon('trash')
export const WebFolderIcon = createLocalIcon('web')
export const FolderOptionsIcon = createLocalIcon('folder-options')
export const MailOpenIcon = createLocalIcon('mail-open')
export const BrushIcon = createLocalIcon('brush')
export const ReloadIcon = createLocalIcon('reload')
export const PowerIcon = createLocalIcon('power')
