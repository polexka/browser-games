export type MinigameKey = 'click_rush' | 'reaction' | 'memo_pairs'

export type FileType =
  | 'text'
  | 'image'
  | 'app'
  | 'corrupted'
  | 'terminal'
  | 'folder'
  | 'puzzle'
  | 'settings'
  | 'notepad'
  | 'paint'
  | 'suite'
  | 'web_client'
  | 'mail_client'
  | 'word_processor'
  | 'pager'
  | 'file_rename'
  | 'virus_chat'
  | 'slippery'
  | 'minigame'
  | 'games_hub'
  | 'music_player'
  | 'retro_wire'

export type FolderItem = {
  label: string
  /** Ключ в `unlockedFiles`, который появится на столе после «восстановления» */
  unlockKey: string
}

/** Ярлык внутри настольной папки — открывает файл по id */
export type FolderShortcutEntry = {
  fileId: string
}

export type NestedFolderNode = {
  id: string
  label: string
  type: 'dir' | 'file' | 'photo'
  content?: string
  /** Путь к картинке в `public/` (например `photos/beach.png`, без ведущего `/`) */
  imageSrc?: string
  children?: NestedFolderNode[]
}

export interface FileEntity {
  id: string
  name: string
  type: FileType
  content: string
  /** Пока флаг не поднят, вместо `content` показывается этот текст */
  contentUntil?: { flag: string; content: string }
  /** Если `true` — текст будет отображаться «битым», но тип/иконка файла не меняются */
  corruptText?: boolean
  /** Icon appears only after this key is present in `unlockedFiles` */
  gate?: string
  /** `false` — нет ярлыка на столе (доступ из меню Пуск / папок). По умолчанию `true` */
  desktopIcon?: boolean
  /** Для `type: 'folder'` — элементы корзины / каталога */
  folderItems?: FolderItem[]
  /** Ярлыки внутри папки на столе (открыть приложение/файл) */
  folderShortcuts?: FolderShortcutEntry[]
  /** Вложенное дерево (папки с фото и т.д.) */
  folderTree?: NestedFolderNode[]
  /** Для `type: 'minigame'` */
  minigameKey?: MinigameKey
}
