import type { NestedFolderNode } from '../../entities/FileEntity'

export const PHOTOS_TREE: NestedFolderNode[] = [
  {
    id: 'ph-vac',
    label: 'отпуск_2003',
    type: 'dir',
    children: [
      {
        id: 'ph-beach',
        label: 'пляж.jpg',
        type: 'photo',
        imageSrc: 'photos/vacation-beach.png',
        content: 'Песок шуршит. Солнце выглядит как пережжённый пиксель.',
      },
      {
        id: 'ph-cat',
        label: 'кот_размытый.png',
        type: 'photo',
        imageSrc: 'photos/blurry-cat.png',
        content: 'Кот существует только в области неопределённости JPEG.',
      },
    ],
  },
  {
    id: 'ph-corp',
    label: 'корпоратив_2005',
    type: 'dir',
    children: [
      {
        id: 'ph-team',
        label: 'команда_у_ёлки.jpg',
        type: 'photo',
        imageSrc: 'photos/office-party.png',
        content: 'Все улыбаются одинаково — как будто это было в договоре.',
      },
      {
        id: 'ph-cake',
        label: 'торт_разрезан.jpg',
        type: 'photo',
        imageSrc: 'photos/corporate-cake.png',
        content: 'Сливки держатся на честном слове и старых фотографиях.',
      },
    ],
  },
  {
    id: 'ph-scans',
    label: 'сканы_из_альбома',
    type: 'dir',
    children: [
      {
        id: 'ph-grandma',
        label: 'бабушка_диван.tif',
        type: 'photo',
        imageSrc: 'photos/grandma-scan.png',
        content: 'Плёнка помнила больше, чем сканер успел переварить.',
      },
    ],
  },
  {
    id: 'ph-sys',
    label: 'системные_не_трогать',
    type: 'dir',
    children: [
      {
        id: 'ph-readme',
        label: '0_СТАРТ.txt',
        type: 'file',
        content: 'Здесь нет фотографий. Здесь честность.',
      },
    ],
  },
]

/** Глубокая «матрёшка» папок с глупой наградой в конце */
export function buildDeepFolderTree(depth = 6): NestedFolderNode[] {
  const silly = `Поздравляем.

Вы прошли ${depth} уровней вложенности ради этого файла.
Система гордится вашим упрямством и немного смущена.

P.S. Переименование файлов на столе — отдельный вид спорта.`

  const inner = (d: number): NestedFolderNode => {
    if (d <= 0) {
      return {
        id: 'deep-prize',
        label: 'секрет_в_конце.txt',
        type: 'file',
        content: silly,
      }
    }
    return {
      id: `deep-${d}`,
      label: d === depth ? '📁 ещё_одна_папка' : `📁 уровень_${d}`,
      type: 'dir',
      children: [inner(d - 1)],
    }
  }
  return [inner(depth)]
}
