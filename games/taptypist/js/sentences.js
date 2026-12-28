import { estimateTypingSec } from "./game-rules.js";

/** Фразы кампании и бесконечного режима. Все символы должны быть в keypad-layout. */

/**
 * Бесконечный режим: короткие смс нулевых, без прямого «ты» в бытовых вставках.
 * Только строчные буквы, пробелы и знаки с клавиши 1: .,?!'
 */
const ENDLESS_EN = [
  "its me. are you there",
  "the line crackles. i hear you",
  "same number as years ago",
  "i kept the old sim card",
  "you never said goodbye properly",
  "the basement light still flickers",
  "meet me where we hid the notes",
  "i found your message in a draft",
  "they said you moved east",
  "rain on the tin roof again",
  "do you remember the code word",
  "moth. that was the code word",
  "i waited by the payphone",
  "your voice sounds smaller now",
  "the wires hum when it storms",
  "i typed this three times over",
  "sorry. pocket dial maybe",
  "not sorry. i meant to call",
  "the cafe closed last winter",
  "i still have your spare key",
  "turn left at the broken sign",
  "if you are scared, say blue",
  "blue. i am saying blue now",
  "the cat sits on the keypad",
  "one bar of signal, one hope",
  "i will stay up till you answer",
  "okay. one more try tomorrow",
  "goodnight. the moon is loud",
  "static, then your breath close",
  "i saved every beep you sent",
  "the story ends unless you reply",
  "reply with anything. please",
  "anything. i am still here",
  "the door was open a crack",
  "i heard footsteps, not yours",
  "wrong number. was it really",
  "no. right number. wrong time",
  "can we start mid sentence",
  "mid sentence is where we left",
  "the screen glows green, i wait",
  "mum rang landline. busy tone again",
  "jake txt pub old spot guess where",
  "boss msg fax paper jam. classic",
  "box by door soaked. rain all night",
  "wrong thread oops. pretend not seen",
  "upstairs drip saga. neighbor mood foul",
  "sis from train. one bar left dying",
  "dentist line busy since eight am",
  "marcus couch game. chips bag loud",
  "crew strung lights. block party sat pm",
  "pipe fixed. cold tap runs weird now",
  "taxi looped block. white car old habit",
  "pie on sill cooling. ant risk high",
  "tim sulking bout june cash. same tape",
  "photo lab rolls done. fri noon sharp",
  "school reunion rumor. same old jacket",
  "wrong paul thread. pls ignore drift",
  "rob new chip. old one chewed by dog",
  "grey towel on bench. gym lost n found",
  "lina tram late. milk drama as usual",
  "vera drama still. loud sigh late",
  "ben coat rink floor shame again years",
  "thesis bound thu. copier ate page two",
  "seal show soon. kids nagging endless",
  "vet closed mon. shot wait list long",
  "atm said low funds. usual drill ugh",
  "cousin mo gran cake plan. same old mess",
  "night keys under pot. still same ritual",
  "box by mat. wet dog smell faint",
  "radio called wrong name. still got mug",
  "park kid shares tall coin tale still",
  "eggs at gate if moon out. late joss",
  "mute war in chat. who unmuted why",
  "spam vibe but human underneath maybe",
  "ana landed pager died. taxi queue hell",
  "copier shop thu open. line out door",
  "sublet went quiet. rent question hangs",
  "ex roomie cat van story. over tape",
  "bike chain done sat. shop opens eight",
  "temp office line jam. sat shift rumor",
  "library stamp smudged. date silly clerk",
  "coach field lights. fuse blown again",
  "mug behind bar since fri. dust layer",
  "unknown sender. wrong tower ghost week",
  "pizza vote thin crust wins. six pm",
  "modem blink dance. reboot ritual same",
  "old sim in jacket fluff. deep pocket dig",
  "fridge tape war. milk names multiply",
  "gate pass sticker cracked in sun fade",
  "hike mud out. creek path soup",
  "prepaid beep low again. kiosk trek",
  "snake score wiped. little brother chaos",
];

const ENDLESS_RU = [
  "это я. ты там",
  "связь плохая, но слышу",
  "тот же номер, что тогда",
  "симку не выбрасывала",
  "ты так и не написал, зачем ушёл",
  "в подвале лампа мигает",
  "встретимся там, где записки",
  "нашла твое недописанное смс",
  "говорили, ты уехал на восток",
  "дождь по крыше, как всегда",
  "помнишь наше кодовое слово",
  "мотылек. нет, мотылек",
  "ждала у таксофона до темноты",
  "голос у тебя тише, чем был",
  "провода поют, когда гроза",
  "стирала и набирала три раза",
  "ой, карман, извини",
  "нет, не извини. я специально",
  "наше кафе закрылось зимой",
  "запасной ключ у меня",
  "напротив вывески без буквы е",
  "если страшно, напиши синий",
  "синий. я пишу синий",
  "кот сел на клавиши, мешает",
  "одна палочка сети, одна надежда",
  "не лягу, пока не ответишь",
  "ладно. завтра ещё раз",
  "спокойной. луна сегодня громкая",
  "шум, потом твой выдох близко",
  "храню каждый гудок от тебя",
  "история кончится, если молчишь",
  "ответь чем угодно. прошу",
  "чем угодно. я всё ещё тут",
  "дверь была приоткрыта",
  "шаги, но не твои",
  "ошиблась номером. да",
  "нет. номер верный. время нет",
  "можно с середины фразы",
  "с середины мы и остановились",
  "экран зеленый, я жду",
  "мама звонила занято три раза подряд",
  "лёша пишет пиво в девять как всегда",
  "начальник сам опоздал все молчат в курилке",
  "курьер оставил коробку у двери мокрая",
  "сосед снизу музыка тише ночью наконец",
  "сестра в вагоне связь одна черта писк",
  "в регистратуре зубной очередь с самого утра",
  "катя опять без молока кофе в офисе горький",
  "не тот абонент всем привет извините шум",
  "дядя валя с дачи грибы и лисички",
  "кто то из школы тот же двор шум перемены",
  "тётя с пирогом во дворе ру гудит",
  "водитель у дома белая машина мотор глохнет",
  "отчёт сдали вечером бумага мокрая от кофе",
  "юля шепчет в трубке вечная сказка опять",
  "андрей это не он всё равно пишу в трубку",
  "ночная смена ключи под ковриком у входа",
  "ветеринар закрыт до среды очередь на запись",
  "банк прислал смс баланс ноль р касса",
  "кузина моника бабушке скоро год торт спорят",
  "соседка сверху вода капает снова в ванной",
  "парень из зала забыл полотенце серое на скамье",
  "курьер не дозвонился пакет у консьержа",
  "лера из отпуска карта магнитолы сломалась опять",
  "таксист с той улицы вечно ругается на сеть",
  "подруга бывшей передаёт привет странный повод",
  "охранник поста пропуск на завтра бумага мятая",
  "дворник нашёл ключи у мусорки без брелка",
  "в библиотеке путаница с датой в штампе смешно",
  "тренер с поля ворота открыты трава мокрая",
  "кружка осталась в кафе с прошлой пятницы пыль",
  "сосед по хостелу молоко с меткой скотч опять",
  "охрана пропуск до завтра потом новый штамп",
  "дождь пошёл поход отменяю грязь по колено",
  "бюро находок шарф детский шерсть бежевый",
  "не та вышка связь две палки то четыре прыгает",
  "пицца тонкое тесто как всегда ждём у двери",
  "домофон опять писк в десять вечера ад",
  "нашла в куртке симку старую лайф плюс",
  "временная работа смена в субботу гудки",
  "веломастер цепь готова завтра до двух очередь",
  "аренда первое число молчание уже неделя странно",
  "бывший сосед с котом переехал без шума ночью",
  "радио вещает фамилия совпала с моей смех",
  "агентство снова занято потом гудки короткие",
  "копирка жует бумагу очередь из пары нервы",
  "мама пишет опять гудок я знаю отключила",
  "папа шины зимние поставил сам в гараже грязь",
  "бабушка в гости воскресенье пирог яблоки запах",
  "свёкор спрашивал дорога сухая или нет грязь",
  "кредитка заблокирована в пятницу вечером само",
  "сантехник завтра с десяти до двух ждём",
  "электрик говорит щиток щёлкает ночами пугает",
  "консьерж посылка лежит на столе пыльная",
  "учитель в школе вызов завтра без подробностей",
  "няня пишет малыш уснул без сказки тихо",
  "автоответчик жужжит тишина потом гудок длинный",
  "чужой номер вышка близко помехи шипение",
  "подруга с танцев зал зеркало сломано угол",
  "брат с армии телеграмма короткая всё ок",
  "тётя с дачи огурцы в банке солёные банка",
  "сосед по парковке фары забыли горят вечером",
];

/** Обычные фразы кампании; на какой уровень попадёт фраза, решает время её набора. */
const CAMPAIGN_EN = [
  "hi",
  "ok",
  "no",
  "go",
  "we",
  "me",
  "call me",
  "big red",
  "old dog",
  "sun set",
  "ice tea",
  "low battery",
  "wait for me",
  "who is this",
  "look outside",
  "bring a torch",
  "same old bench",
  "key under the mat",
  "lost my charger",
  "two missed calls",
  "type fast win big",
  "old phone new game",
  "green lcd dim glow",
  "nine keys hold whole worlds",
  "soft glow on tired eyes",
  "tap once think twice",
  "press keys with care",
  "wait for letter lock",
  "stars and score climb",
  "each tap shapes meaning",
  "hunt the word in dim light",
  "slow hands win calm hearts",
  "one miss then try again",
  "the quick brown fox jumps",
  "lazy summer days near lake",
  "tiny keys remember youth",
  "old brick phone warm pocket",
  "who still writes in letters",
  "i count steps between sounds",
  "think twice then press once",
  "small screen large memories",
  "rain taps glass i type on",
];

const CAMPAIGN_RU = [
  "да",
  "нет",
  "ой",
  "ну",
  "так",
  "ещё",
  "звони мне",
  "мой друг",
  "лето жарко",
  "ночь тиха",
  "дом у реки",
  "кто это",
  "жду тебя",
  "купи хлеба",
  "скинь номер",
  "кто это пишет",
  "выходи во двор",
  "батарея садится",
  "два пропущенных",
  "встретимся в шесть",
  "набирай быстро смело",
  "старый телефон новый день",
  "зелёный экран тёплый свет",
  "девять клавиш целый мир",
  "тише палец выше слух",
  "связь ловит у самого окна",
  "цифры ждут твоих пальцев",
  "пауза фиксирует букву",
  "звёзды растут с очками",
  "не спеши линия дорогая",
  "слышу гудок сердце быстрее",
  "пиши короче так дешевле",
  "буква к букве шаг за шагом",
  "щенок бежит по тропинке",
  "тихий вечер у окна",
  "мороз и солнце день чудесный",
  "старый друг лучше новых двух",
  "под звон колёс засыпаю вскоре",
  "чай сладкий разговор длинный",
  "у реки туман в доме тишина",
  "письмо дошло ты не поверишь",
  "ветер в проводах зима близко",
];

/**
 * Сюжетные фразы кампании (часть из бесконечного режима, со своими ЖК-эффектами): уровень → фраза.
 * Вопросы и ответы стоят на соседних уровнях, поэтому порядок здесь фиксированный.
 */
const STORY_EN = {
  9: "its me. are you there",
  12: "do you remember the code word",
  13: "moth. that was the code word",
  14: "if you are scared, say blue",
  15: "blue. i am saying blue now",
  17: "one bar of signal, one hope",
  18: "goodnight. the moon is loud",
};

const STORY_RU = {
  7: "это я. ты там",
  12: "помнишь наше кодовое слово",
  13: "мотылек. нет, мотылек",
  14: "если страшно, напиши синий",
  15: "синий. я пишу синий",
  17: "одна палочка сети, одна надежда",
  18: "спокойной. луна сегодня громкая",
};

/** Какой длины фраза нужна на уровне: секунды набора у среднего игрока, уровни с 1. */
const CAMPAIGN_TYPING_SEC = [
  3.3, 3.3, 3.3, 8.5, 10, 12, 14.3, 17, 20, 23, 26, 28, 28, 28, 28, 30.5, 31, 32,
];

/** Допустимое отклонение от нужной длины: доля и минимум в секундах */
const TYPING_SPREAD = 0.12;
const TYPING_SPREAD_MIN_SEC = 1;

/** Меньше стольких вариантов на уровне не оставляем */
const MIN_CHOICES = 3;

/** Обычные фразы кампании (для проверок и инструментов). */
export function getCampaignPool(lang) {
  return lang === "ru" ? CAMPAIGN_RU : CAMPAIGN_EN;
}

/** Сюжетные фразы кампании: уровень → фраза. */
export function getCampaignStory(lang) {
  return lang === "ru" ? STORY_RU : STORY_EN;
}

/**
 * Фраза для уровня кампании: сюжетная, если она назначена, иначе случайная подходящей длины.
 * @param {string} lang
 * @param {number} level — номер уровня, с 1
 * @param {Set<string>} [usedInRun] — фразы, уже показанные в этом забеге
 */
export function campaignSentence(lang, level, usedInRun = new Set()) {
  let pick = getCampaignStory(lang)[level];
  if (!pick) {
    const wanted = CAMPAIGN_TYPING_SEC[level - 1];
    const spread = Math.max(TYPING_SPREAD_MIN_SEC, wanted * TYPING_SPREAD);
    const byDistance = getCampaignPool(lang)
      .filter((phrase) => !usedInRun.has(phrase))
      .map((phrase) => ({ phrase, off: Math.abs(estimateTypingSec(phrase, lang) - wanted) }))
      .sort((a, b) => a.off - b.off);
    const fitting = byDistance.filter((c, i) => i < MIN_CHOICES || c.off <= spread);
    pick = fitting[Math.floor(Math.random() * fitting.length)].phrase;
  }
  usedInRun.add(pick);
  return pick;
}

/**
 * Фраза для бесконечного режима (отдельный сюжетный пул).
 * @param {string} lang
 * @param {Set<string>} [usedInRun]
 */
export function randomEndlessSentence(lang, usedInRun = null) {
  const pool = lang === "ru" ? ENDLESS_RU : ENDLESS_EN;
  if (!usedInRun) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  let available = pool.filter((p) => !usedInRun.has(p));
  if (available.length === 0) {
    for (const p of pool) usedInRun.delete(p);
    available = pool.slice();
  }
  const pick = available[Math.floor(Math.random() * available.length)];
  usedInRun.add(pick);
  return pick;
}

/** Пул фраз бесконечного режима (для проверок и инструментов). */
export function getEndlessPool(lang) {
  return lang === "ru" ? ENDLESS_RU : ENDLESS_EN;
}

/**
 * Визуальный эффект ЖК-экрана для отдельных фраз (в кампании — для сюжетных).
 * Ключ — точная строка фразы (как в ENDLESS_EN / ENDLESS_RU).
 * @type {Record<string, "signal"|"static"|"cracked"|"flicker"|"rain"|"moon"|"cat"|"blue">}
 */
const ENDLESS_LCD_EFFECT = {
  // сеть / уровень сигнала
  "one bar of signal, one hope": "signal",
  "sis from train. one bar left dying": "signal",
  "prepaid beep low again. kiosk trek": "signal",
  "modem blink dance. reboot ritual same": "signal",
  "связь плохая, но слышу": "signal",
  "одна палочка сети, одна надежда": "signal",
  "сестра в вагоне связь одна черта писк": "signal",
  "не та вышка связь две палки то четыре прыгает": "signal",

  // помехи / шум / линия
  "static, then your breath close": "static",
  "the line crackles. i hear you": "static",
  "the wires hum when it storms": "static",
  "unknown sender. wrong tower ghost week": "static",
  "шум, потом твой выдох близко": "static",
  "провода поют, когда гроза": "static",
  "чужой номер вышка близко помехи шипение": "static",
  "домофон опять писк в десять вечера ад": "static",
  "агентство снова занято потом гудки короткие": "static",
  "автоответчик жужжит тишина потом гудок длинный": "static",

  // трещины / стекло
  "gate pass sticker cracked in sun fade": "cracked",
  "подруга с танцев зал зеркало сломано угол": "cracked",

  // мигание / нестабильный свет
  "the basement light still flickers": "flicker",
  "в подвале лампа мигает": "flicker",
  "электрик говорит щиток щёлкает ночами пугает": "flicker",

  // дождь / влага
  "rain on the tin roof again": "rain",
  "box by door soaked. rain all night": "rain",
  "дождь по крыше, как всегда": "rain",
  "курьер оставил коробку у двери мокрая": "rain",
  "дождь пошёл поход отменяю грязь по колено": "rain",

  // луна / ночь
  "goodnight. the moon is loud": "moon",
  "спокойной. луна сегодня громкая": "moon",

  // кот на клавишах
  "the cat sits on the keypad": "cat",
  "кот сел на клавиши, мешает": "cat",

  // кодовое «синий»
  "if you are scared, say blue": "blue",
  "blue. i am saying blue now": "blue",
  "если страшно, напиши синий": "blue",
  "синий. я пишу синий": "blue",
};

/**
 * Эффект оформления ЖК для фразы или null.
 * @param {string} phrase
 * @returns {"signal"|"static"|"cracked"|"flicker"|"rain"|"moon"|"cat"|"blue"|null}
 */
export function getEndlessLcdEffect(phrase) {
  return ENDLESS_LCD_EFFECT[phrase] ?? null;
}

/**
 * Фоновый звук на весь уровень для отдельных фраз, без привязки к ЖК-эффектам.
 * @type {Record<string, "electric_click"|"keys_jingle"|"water_drip"|"music_fade"|"crowd_murmur"|"soft_hiss"|"wire_hum"|"paper_churn"|"busy_gaps"|"high_ping">}
 */
const ENDLESS_LEVEL_AMBIENCE = {
  "электрик говорит щиток щёлкает ночами пугает": "electric_click",
  "дворник нашёл ключи у мусорки без брелка": "keys_jingle",
  "соседка сверху вода капает снова в ванной": "water_drip",
  "сосед снизу музыка тише ночью наконец": "music_fade",
  "в регистратуре зубной очередь с самого утра": "crowd_murmur",
  "шум, потом твой выдох близко": "soft_hiss",
  "static, then your breath close": "soft_hiss",
  "провода поют, когда гроза": "wire_hum",
  "the wires hum when it storms": "wire_hum",
  "чужой номер вышка близко помехи шипение": "soft_hiss",
  "копирка жует бумагу очередь из пары нервы": "paper_churn",
  "мама звонила занято три раза подряд": "busy_gaps",
  "агентство снова занято потом гудки короткие": "busy_gaps",
  "домофон опять писк в десять вечера ад": "high_ping",
  "автоответчик жужжит тишина потом гудок длинный": "wire_hum",
  "coach field lights. fuse blown again": "electric_click",
  "night keys under pot. still same ritual": "keys_jingle",
  "upstairs drip saga. neighbor mood foul": "water_drip",
  "dentist line busy since eight am": "crowd_murmur",
  "copier shop thu open. line out door": "crowd_murmur",
  "marcus couch game. chips bag loud": "music_fade",
  "thesis bound thu. copier ate page two": "paper_churn",
};

/**
 * @param {string} phrase
 * @returns {"electric_click"|"keys_jingle"|"water_drip"|"music_fade"|"crowd_murmur"|"soft_hiss"|"wire_hum"|"paper_churn"|"busy_gaps"|"high_ping"|null}
 */
export function getEndlessLevelAmbience(phrase) {
  return ENDLESS_LEVEL_AMBIENCE[phrase] ?? null;
}
