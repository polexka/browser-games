import { createElement, type ComponentType } from 'react'
import {
  TerminalIcon,
  NotepadIcon,
  GamesIcon,
  FolderIcon,
  MusicIcon,
  SettingsIcon,
  FolderOpenIcon,
  MailIcon,
  DocumentIcon,
  PaintIcon,
  TrashFullIcon,
  TrashIcon,
  WebFolderIcon,
  FolderOptionsIcon,
  MailOpenIcon,
  BrushIcon,
} from './localOldIcons'
import type { FileEntity } from '../entities/FileEntity'

export type AeroIconComponent = ComponentType<{ size?: number | string; className?: string }>

const BrokenSymbolIcon: AeroIconComponent = ({ size = 16, className }) =>
  createElement(
    'span',
    {
      className,
      style: {
        display: 'inline-block',
        lineHeight: 1,
        fontSize: typeof size === 'number' ? `${size}px` : size,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
      },
      'aria-hidden': true,
    },
    '⍰',
  )

export function getFileAeroIcon(file: FileEntity): AeroIconComponent {
  if (file.id === 'recycle_bin') return TrashIcon

  switch (file.type) {
    case 'image':
      return WebFolderIcon
    case 'app':
      return GamesIcon
    case 'terminal':
      return TerminalIcon
    case 'folder':
      return FolderOpenIcon
    case 'puzzle':
      return FolderOptionsIcon
    case 'corrupted':
      return BrokenSymbolIcon
    case 'settings':
      return SettingsIcon
    case 'notepad':
      return DocumentIcon
    case 'paint':
      return PaintIcon
    case 'suite':
      return FolderIcon
    case 'web_client':
      return WebFolderIcon
    case 'mail_client':
      return MailOpenIcon
    case 'word_processor':
      return NotepadIcon
    case 'pager':
      return MailIcon
    case 'file_rename':
      return FolderIcon
    case 'virus_chat':
      return TrashFullIcon
    case 'slippery':
      return FolderOpenIcon
    case 'minigame':
    case 'games_hub':
      return GamesIcon
    case 'music_player':
      return MusicIcon
    case 'retro_wire':
      return TerminalIcon
    case 'text':
      return NotepadIcon
    default:
      return BrushIcon
  }
}
