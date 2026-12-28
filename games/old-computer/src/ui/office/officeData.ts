export type PageKind = 'static' | 'iq' | 'bread' | 'directory'

export type FakePage = {
  url: string
  title: string
  body: string
  kind?: PageKind
}

export const STATIC_PAGES_RU: FakePage[] = [
  {
    url: 'about:ничего',
    title: 'Пустая страница',
    body: 'Здесь могла быть ваша реклама. Вместо неё — тишина и честность.',
  },
  {
    url: 'http://локал.нет/новости',
    title: 'Новости, которых нет',
    body: 'Сегодня ничего не произошло. Браузер доволен.',
  },
  {
    url: 'https://example.invalid/help',
    title: 'Справка',
    body: 'Если что-то не работает — это часть опыта. Обновите страницу в голове.',
  },
  {
    url: 'http://iq.local/test',
    title: 'Тест «интеллект-лайт»',
    body: '',
    kind: 'iq',
  },
  {
    url: 'http://bread.today/quiz',
    title: 'Какой ты хлеб сегодня',
    body: '',
    kind: 'bread',
  },
  {
    url: 'http://dom.local/kniga',
    title: 'Домовая книга',
    kind: 'directory',
    body: `Жильцы сокращены до трёх букв. Для порядка.

кв. 2   PNK  поливает кактус
кв. 3   SMR  гасит свет
кв. 7   KOI  жалоб нет
кв. 12  IVA  ходит
кв. 14  ZAV  жалуется на кв. 12

Последнее обновление: 12.04. С тех пор никто не переезжал. Или никто не сообщал.`,
  },
]

export const STATIC_PAGES_EN: FakePage[] = [
  {
    url: 'about:void',
    title: 'Blank page',
    body: 'Your ad could live here. Instead: silence and honesty.',
  },
  {
    url: 'http://local.none/news',
    title: 'News that never arrived',
    body: 'Nothing happened today. The browser is fine with that.',
  },
  {
    url: 'https://example.invalid/help',
    title: 'Help',
    body: 'If it breaks — that is part of the experience. Refresh in your head.',
  },
  {
    url: 'http://iq.local/test',
    title: 'Lite IQ check',
    body: '',
    kind: 'iq',
  },
  {
    url: 'http://bread.today/quiz',
    title: 'What bread are you today',
    body: '',
    kind: 'bread',
  },
  {
    url: 'http://house.local/register',
    title: 'House register',
    kind: 'directory',
    body: `Tenants are shortened to three letters. For the sake of order.

flat 2   PNK  waters a cactus
flat 3   SMR  turns off lights
flat 7   KOI  no complaints
flat 12  IVA  walks
flat 14  ZAV  complains about flat 12

Last updated: 12.04. Nobody has moved since. Or nobody has said so.`,
  },
]

export const MAILS_RU = [
  {
    from: 'boss@local',
    subj: 'Срочно (не срочно)',
    body: 'Переименуйте файл на столе через приложение «Мастер_переименования». Спасибо.',
  },
  { from: 'news@void', subj: 'Рассылка пустоты', body: 'Вложений нет. Надежда вложена в тему письма.' },
]

export const MAILS_EN = [
  {
    from: 'boss@local',
    subj: 'Urgent (not really)',
    body: 'Rename the desktop file via the «Rename_wizard» app. Thanks.',
  },
  { from: 'news@void', subj: 'Void newsletter', body: 'No attachments. Hope lives in the subject line.' },
]
