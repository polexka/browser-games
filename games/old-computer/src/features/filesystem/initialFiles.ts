import type { FileEntity } from '../../entities/FileEntity'
import { PHOTOS_TREE, buildDeepFolderTree } from './folderTrees'

export const INITIAL_FILES: FileEntity[] = [
  {
    id: 'readme',
    name: '0_START.txt',
    type: 'text',
    content: `Коротко: это «Старый Компьютер Симулятор» — не ОС, а игра на рабочем столе.

Главное — откройте «1_ПРОТОКОЛ.txt» (иконка на столе): там «протокол синхронизации» и что искать в логах.
Журнал («журнал.txt») открывает «фрагмент.dat». «Браузер» оживёт после «диагностика_сети.exe» в папке «Сеть».

На столе — папки «Офис», «Игры_и_медиа», «Сеть» и прочие ярлыки.

После первого открытия этого файла почта и логи начнут приходить с задержкой — сессия любит тишину.`,
  },
  {
    id: 'protocol',
    name: '1_PROTOCOL.txt',
    type: 'text',
    content: `ПРОТОКОЛ СИНХРОНИЗАЦИИ ПАМЯТИ (черновик)

Цель: восстановить целостность «рабочего дня», который никогда не закончился.

Вам понадобятся три «сигилла» — не магия, а три разных вида доказательства, которые система когда-то разнесла по разным файлам:
1) след из низкоуровневого сегмента (часто выглядит как 0x..)
2) число из «вспышек» (считайте аккуратно, не спешите)
3) короткий код «соседей» (три буквы)

Когда всё соберёте, откроется «ТЕРМИНАЛ.APP». Команда синхронизации:
  sync <КОД>
Код пишите слитно или через дефис — система простит формат, но не простит невнимательность.

Побочные задания (не обязательны, но углубляют сессию):
— Корзина: иногда «удалённое» можно вернуть.
— «огоньки.exe»: маленькая головоломка. Ей не нужен сюжет, ей нужен порядок.

Сброс сессии: кнопка «новая игра…» в правом верхнем углу (с подтверждением).`,
  },
  {
    id: 'journal',
    name: 'journal.txt',
    type: 'text',
    content: `12.04 — тихо. Вентилятор гудит как далёкий прибой.

Я оставляю записки здесь, потому что папка "Мои документы" кажется честнее людей.

Если вы это читаете — значит, стол снова собрался. Не бойтесь дрожания: это не ошибка, это напоминание.

P.S. Если protocol кажется пугающе официальным — это маска. Под маской обычно скучает кто-то один.`,
  },
  {
    id: 'system_cfg',
    name: 'system.cfg',
    type: 'corrupted',
    content: `[shell]
theme=classic
transparency=0

[memory]
checksum=??????
note=не открывайте «фрагмент.dat», пока не готовы услышать эхо

[telemetry]
hint=иногда ответ лежит не в тексте, а в ритме: сколько раз экран «дышит»`,
  },
  {
    id: 'waveform',
    name: 'waveform.log',
    type: 'text',
    corruptText: true,
    gate: 'protocol_open',
    content: `СЕГМЕНТ: визуальный лог вспышек (условный)

Ниже — «пики». Считайте только полные пики (▲), не перепады.

   ▲     ▲  ▲      ▲        ▲
  / \\   / \\/ \\    / \\      / \\
 /   \\_/   \\   \\__/   \\____/   \\

Итого полных пиков: пять.

(Если вы насчитали другое — подождите минуту и пересчитайте. Спешка ломает память.)`,
  },
  {
    id: 'neighbors',
    name: 'neighbors.tsv',
    type: 'text',
    gate: 'protocol_open',
    content: `id\tname\tunit\tnote
01\tИванов\t12\tшум в коридоре
02\tKOI\t7\tстрока помечена как «тихая»
03\tСмирнов\t3\tчасто выключает свет

Подсказка протокола: «три буквы» — это не имя человека, это код строки, который система когда-то использовала как псевдоним ключа.`,
  },
  {
    id: 'fragment',
    name: 'fragment.dat',
    type: 'corrupted',
    content: `Часть кода из протокола (низкоуровневый след)

Первая половина для команды sync — две hex-цифры. Пишите как есть, без «0x»:
  7F

Ниже — битый хвост файла:
SEGMENT 0x7F: userland dreams // stack trace truncated // KERNEL WHISPERS: you were here before`,
    gate: 'fragment',
  },
  {
    id: 'memory_log',
    name: 'memory_log.txt',
    type: 'corrupted',
    content: `Файл памяти #004

Мы не храним ваши секреты. Мы храним следы того, как вы смотрели на экран, когда было одиноко.

Иногда "удалить" значит "переложить в тень". Иногда "пустой рабочий стол" — это самый шумный сигнал.

— системный голос, очень тихий`,
    gate: 'memory_log',
  },
  {
    id: 'delayed_mail',
    name: 'delayed_mail.eml',
    type: 'corrupted',
    gate: 'delayed_90s',
    content: `From: no-reply@local.session
To: you@desktop.local
Subject: письмо, которое не спешило

Тело:

«Я шёл к вам 90 секунд. Это мало для человека и много для ожидания.

Если вы всё ещё здесь — спасибо. Память любит тех, кто не закрывает окно сразу после открытия.»`,
  },
  {
    id: 'deep_scan',
    name: 'deep_scan.log',
    type: 'text',
    gate: 'delayed_4m',
    content: `ГЛУБОКИЙ СКАН (через ~4 минуты присутствия)

Наблюдение A: иконки слегка «дышат» — это нормально.
Наблюдение B: в корзине иногда лежит то, что вы не помните.
Наблюдение C: протокол синхронизации — не угроза. Это инструкция к бережности.

Если вы дошли до этого файла, вы уже подарили сессии кусок настоящего времени.`,
  },
  {
    id: 'visitor',
    name: 'visitor.ini',
    type: 'text',
    corruptText: true,
    gate: 'delayed_8m',
    content: `[visitor]
mood=спокойный
intent=наблюдение

[message]
text=Вы остались достаточно долго, чтобы стать «гостем», а не «кликом».
text=Это редкость. Сохраните это ощущение — оно полезно вне игры.`,
  },
  {
    id: 'drift_letter',
    name: 'drift_letter.txt',
    type: 'text',
    gate: 'delayed_12m',
    content: `Письмо, которое плыло двенадцать минут

Иногда сюжет — это не загадка, а дистанция.

Если вы читаете это, значит вы действительно жили на столе: открывали, ждали, возвращались. Это и есть «игра» в том виде, в каком она мне нужна.

Финальная тайна скромная: синхронизация — не про код. Код — повод. Про то, чтобы вы внимательно посмотрели на мусор, на логи, на корзину, на огоньки.

— остаток процесса`,
  },
  {
    id: 'terminal_app',
    name: 'TERMINAL.APP',
    type: 'terminal',
    content: 'Консоль сессии. Введите help.',
    gate: 'terminal',
  },
  {
    id: 'vault',
    name: 'vault.log',
    type: 'text',
    content: `СИНХРОНИЗАЦИЯ: OK

Сегменты выровнены. Контрольная фраза собрана из тишины и внимательности.

Дальше — не награда, а место:
вы можете закрыть всё и уйти, а можете оставить окно открытым, как ночник.

Если хотите «мягкий финал» — откройте «конец.txt».
Если хотите финал после кода — откройте «финал.txt».`,
    gate: 'vault',
  },
  {
    id: 'finale',
    name: 'finale.txt',
    type: 'text',
    gate: 'epilogue',
    content: `ФИНАЛ (после синхронизации)

Вы сделали это не «правильно», а по-настоящему: читали, сопоставляли, возвращались.

Так выглядит маленькая победа над спешкой.

Если захотите пережить заново — кнопка «сброс» в углу очистит сохранение.`,
  },
  {
    id: 'system_settings',
    name: 'Параметры',
    type: 'settings',
    content: 'Тема рабочего стола и режим «особого» интерфейса.',
  },
  {
    id: 'notepad_app',
    name: 'Блокнот',
    type: 'notepad',
    content: 'Простой блокнот. Текст сохраняется между сеансами.',
  },
  {
    id: 'paint',
    name: 'Paint',
    type: 'paint',
    desktopIcon: false,
    content: 'Рисуйте мышью. Цвета из палитры; рисунок сохраняется вместе с игрой (кнопка «Сохранить» — сразу в файл сохранения).',
  },
  {
    id: 'games_hub',
    name: 'Игры',
    type: 'games_hub',
    desktopIcon: false,
    content: 'Раздел как в старом меню «Игры»: сапёр, змейка и быстрый доступ к .exe.',
  },
  {
    id: 'media_player',
    name: 'Медиаплеер',
    type: 'music_player',
    desktopIcon: false,
    content: 'Плейлист с процедурным синтезированным звуком. Включите звук на панели — иначе только бегунок.',
  },
  {
    id: 'net_doctor',
    name: 'net_doctor.exe',
    type: 'retro_wire',
    desktopIcon: false,
    content: 'Диагностика линии: соедините цвета. После успеха ярлык «Браузер» снова «в сети».',
  },
  {
    id: 'mg_click_rush',
    name: 'click_rush.exe',
    type: 'minigame',
    minigameKey: 'click_rush',
    desktopIcon: false,
    content: '10 секунд — кликайте по цели. Каждое попадание — очко.',
  },
  {
    id: 'mg_reaction',
    name: 'reaction.exe',
    type: 'minigame',
    minigameKey: 'reaction',
    desktopIcon: false,
    content: 'Тест реакции: зелёный — жмите сразу. Чем быстрее, тем выше счёт.',
  },
  {
    id: 'mg_memo',
    name: 'memo_pairs.exe',
    type: 'minigame',
    minigameKey: 'memo_pairs',
    desktopIcon: false,
    content: 'Память на 4 пары. Меньше переворотов — выше счёт.',
  },
  {
    id: 'office_suite',
    name: 'Офисный_пакет',
    type: 'suite',
    desktopIcon: false,
    content: 'Word и таблицы в одном окне. Откройте из папки «Офис» на столе.',
  },
  {
    id: 'desk_office',
    name: 'Офис',
    type: 'folder',
    content: 'Браузер, почта, офисный пакет и мастер переименования.',
    folderShortcuts: [
      { fileId: 'app_browser' },
      { fileId: 'app_mail' },
      { fileId: 'office_suite' },
      { fileId: 'rename_wizard' },
    ],
  },
  {
    id: 'desk_fun',
    name: 'Игры_и_медиа',
    type: 'folder',
    content: 'Игры, мини-игры, огоньки, Паинт и плеер.',
    folderShortcuts: [
      { fileId: 'games_hub' },
      { fileId: 'mg_click_rush' },
      { fileId: 'mg_reaction' },
      { fileId: 'mg_memo' },
      { fileId: 'lights' },
      { fileId: 'media_player' },
      { fileId: 'paint' },
    ],
  },
  {
    id: 'desk_net',
    name: 'Сеть',
    type: 'folder',
    content: 'Починка линии, «чат» и странный гость после протокола.',
    folderShortcuts: [
      { fileId: 'net_doctor' },
      { fileId: 'app_pager' },
      { fileId: 'stranger_chat' },
    ],
  },
  {
    id: 'app_browser',
    name: 'Браузер',
    type: 'web_client',
    desktopIcon: false,
    content: 'Локальный браузер без интернета, пока не почините «диагностика_сети.exe». Каталог страниц и тесты.',
  },
  {
    id: 'app_mail',
    name: 'Почта',
    type: 'mail_client',
    desktopIcon: false,
    content: 'Входящие без SMTP: два письма и тишина.',
  },
  {
    id: 'app_pager',
    name: 'ICQ_почти',
    type: 'pager',
    desktopIcon: false,
    content: 'Контакты и короткие фразы. «незнакомец.exe» в списке после открытия протокола.',
  },
  {
    id: 'rename_wizard',
    name: 'Мастер_переименования',
    type: 'file_rename',
    desktopIcon: false,
    content: 'Переименуйте «Переименуй_меня.txt» на столе — тот самый квест.',
  },
  {
    id: 'stranger_chat',
    name: 'stranger.exe',
    type: 'virus_chat',
    gate: 'protocol_open',
    desktopIcon: false,
    content: 'Прямой диалог после чтения протокола. Ветвления и «артефакты» экрана — по вашим кнопкам.',
  },
  {
    id: 'slippery_quest',
    name: 'убегающие_кнопки.bat',
    type: 'slippery',
    content: 'Диалог, в котором кнопки не любят курсор.',
  },
  {
    id: 'rename_me',
    name: 'Переименуй_меня.txt',
    type: 'text',
    content:
      'Этот файл можно переименовать через ярлык «Мастер_переименования». После подтверждения на столе появится сюрприз.',
  },
  {
    id: 'rename_cookie',
    name: 'cookie_secret.txt',
    type: 'text',
    gate: 'rename_quest_prize',
    content:
      'Вы прошли бюрократический квест переименования. Печенька виртуальная, зато галочка в душе настоящая.',
  },
  {
    id: 'my_photos',
    name: 'Мои_фото',
    type: 'folder',
    content: 'Папка с «снимками». Откройте вложенные каталоги.',
    folderTree: PHOTOS_TREE,
  },
  {
    id: 'nested_fun',
    name: 'ещё_папка',
    type: 'folder',
    content: 'Внутри много папок. В конце — файл, ради которого стоило кликать.',
    folderTree: buildDeepFolderTree(7),
  },
  {
    id: 'lights',
    name: 'lights.exe',
    type: 'puzzle',
    desktopIcon: false,
    content:
      'Мини-головоломка: выключите все огоньки. Клик по клетке переворачивает её и соседей по стороне и сверху/снизу (не по диагонали).',
  },
  {
    id: 'recycle_bin',
    name: 'Корзина',
    type: 'folder',
    content: 'Удалённые объекты (восстановление не гарантирует «правду», только присутствие).',
    folderItems: [{ label: 'lost_memo.txt', unlockKey: 'lost_memo' }],
  },
  {
    id: 'lost_memo',
    name: 'lost_memo.txt',
    type: 'corrupted',
    gate: 'lost_memo',
    content: `Восстановленная записка

«Я думала, что удаление — это чистота. Оказалось — это перенос в другое внимание».

Если вы вернули это из корзины — вы уже прошли маленький квест без протокола.`,
  },
  {
    id: 'lights_reward',
    name: 'congrats.txt',
    type: 'text',
    gate: 'lights_reward',
    content: `Отлично.

Огоньки любят упрямство больше, чем «ум».

Награда скромная: вы умеете сидеть с задачей. Это редкость.`,
  },
  {
    id: 'end_note',
    name: 'end.txt',
    type: 'corrupted',
    content: `Спасибо, что остались.

Если глючит — это не наказание. Это бережная, неловкая попытка удержать тепло старого интерфейса.

Вы можете закрыть окна. Рабочий стол останется.

P.S. Если откроете «хранилище.log» — этот текст станет ещё честнее.`,
    gate: 'ending',
  },
]
