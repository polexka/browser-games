import type { FileEntity, NestedFolderNode } from '../entities/FileEntity'
import { FILE_CONTENT_EN, FILE_CONTENT_UNTIL_EN } from './locales/fileContentEn'
import { FILE_NAME_EN } from './locales/fileNameEn'
import { FILE_NAME_RU } from './locales/fileNameRu'
import { NESTED_NODE_EN } from './locales/nestedLocaleEn'

export type UiLocale = 'ru' | 'en'

const RENAME_ME_DEFAULT_RU = 'Переименуй_меня.txt'

/** Подпись файла в UI (иконка, Пуск, заголовок окна) для выбранного языка. */
export function displayFileName(file: FileEntity, locale: UiLocale): string {
  if (locale === 'en') {
    if (file.id === 'rename_me' && file.name !== RENAME_ME_DEFAULT_RU) return file.name
    return FILE_NAME_EN[file.id] ?? file.name
  }
  if (locale === 'ru') {
    if (file.id === 'rename_me' && file.name !== RENAME_ME_DEFAULT_RU) return file.name
    return FILE_NAME_RU[file.id] ?? file.name
  }
  return file.name
}

/** Текст внутри окон «блокнотного» типа и описания папок. */
export function localizedFileContent(
  file: FileEntity,
  locale: UiLocale,
  flags: Record<string, boolean> = {},
): string {
  if (file.contentUntil && !flags[file.contentUntil.flag]) {
    return (locale === 'en' && FILE_CONTENT_UNTIL_EN[file.id]) || file.contentUntil.content
  }
  if (locale !== 'en') return file.content
  return FILE_CONTENT_EN[file.id] ?? file.content
}

export function localizedNestedNode(
  node: NestedFolderNode,
  locale: UiLocale,
): { label: string; content?: string } {
  if (locale !== 'en') return { label: node.label, content: node.content }
  const o = NESTED_NODE_EN[node.id]
  return { label: o?.label ?? node.label, content: o?.content ?? node.content }
}
