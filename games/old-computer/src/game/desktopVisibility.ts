import type { FileEntity } from '../entities/FileEntity'

/** Файл доступен в игре (меню Пуск, папки, квесты): учитывается только `gate` */
export function isFileAccessible(file: FileEntity, unlocked: string[]): boolean {
  if (!file.gate) return true
  return unlocked.includes(file.gate)
}

/** Ярлык на рабочем столе: доступ по gate и не скрыт через `desktopIcon: false` */
export function isFileVisibleOnDesktop(file: FileEntity, unlocked: string[]): boolean {
  if (file.desktopIcon === false) return false
  return isFileAccessible(file, unlocked)
}
