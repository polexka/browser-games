# Браузерные игры

Четыре небольшие игры. Поиграть: https://polexka.github.io/browser-games/

| Игра | Папка |
| --- | --- |
| [ТапТипист](https://polexka.github.io/browser-games/taptypist/): набор фраз на кнопочном телефоне | `games/taptypist` |
| [Старый Компьютер](https://polexka.github.io/browser-games/old-computer/): головоломка на рабочем столе | `games/old-computer` |
| [Клондайк](https://polexka.github.io/browser-games/klondike/): пасьянс | `games/klondike` |
| [Классический судоку](https://polexka.github.io/browser-games/sudoku/) | `games/sudoku` |

## Запуск

Каждая игра — отдельный проект:

```bash
cd games/klondike
npm ci
npm run dev
```

Собрать весь сайт в `_site`:

```bash
./scripts/build-site.sh
```

После каждого пуша в `main` сайт пересобирается и публикуется на GitHub Pages.
