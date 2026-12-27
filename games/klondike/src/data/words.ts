export type WordKind = "normal" | "category_ace";
export type Lang = "ru" | "en";

export type Word = {
  id: number;
  text: string;
  category: string;
  associations: number[];
  tags: string[];
  difficulty: number;
  /** «Туз категории» — только для режима с фундаментом по темам. */
  wordKind?: WordKind;
};

type Seed = {
  text: string;
  category: string;
  tags: string[];
  difficulty: number;
};

type CategoryDef = {
  key: string;
  titleRu: string;
  titleEn: string;
  themeTags: string[];
  wordsRu: string[];
  wordsEn: string[];
};

const CATEGORY_DEFS: CategoryDef[] = [
  { key: "nature", titleRu: "Природа", titleEn: "Nature", themeTags: ["green", "wild", "earth"], wordsRu: ["лес", "река", "океан", "долина", "луг", "буря", "молния", "гора", "пустыня", "остров", "ледник", "вулкан"], wordsEn: ["forest", "river", "ocean", "valley", "meadow", "storm", "lightning", "mountain", "desert", "island", "glacier", "volcano"] },
  { key: "tech", titleRu: "Технологии", titleEn: "Technology", themeTags: ["digital", "code", "network"], wordsRu: ["сервер", "браузер", "компилятор", "база", "роутер", "сенсор", "консоль", "прошивка", "алгоритм", "клавиатура", "монитор", "фаервол"], wordsEn: ["server", "browser", "compiler", "database", "router", "sensor", "console", "firmware", "algorithm", "keyboard", "monitor", "firewall"] },
  { key: "people", titleRu: "Люди", titleEn: "People", themeTags: ["social", "human", "role"], wordsRu: ["учитель", "врач", "пилот", "художник", "инженер", "наставник", "спортсмен", "писатель", "медсестра", "лидер", "музыкант", "архитектор"], wordsEn: ["teacher", "doctor", "pilot", "artist", "engineer", "mentor", "athlete", "writer", "nurse", "leader", "musician", "architect"] },
  { key: "food", titleRu: "Еда", titleEn: "Food", themeTags: ["taste", "kitchen", "meal"], wordsRu: ["хлеб", "паста", "салат", "суп", "сыр", "кофе", "чай", "бургер", "суши", "карри", "печенье", "шоколад"], wordsEn: ["bread", "pasta", "salad", "soup", "cheese", "coffee", "tea", "burger", "sushi", "curry", "cookie", "chocolate"] },
  { key: "space", titleRu: "Космос", titleEn: "Space", themeTags: ["cosmos", "orbit", "stars"], wordsRu: ["планета", "комета", "галактика", "туманность", "орбита", "ракета", "астронавт", "спутник", "телескоп", "метеор", "затмение", "астероид"], wordsEn: ["planet", "comet", "galaxy", "nebula", "orbit", "rocket", "astronaut", "satellite", "telescope", "meteor", "eclipse", "asteroid"] },
  { key: "music", titleRu: "Музыка", titleEn: "Music", themeTags: ["sound", "rhythm", "melody"], wordsRu: ["гитара", "пианино", "барабаны", "скрипка", "хор", "темп", "мелодия", "гармония", "альбом", "концерт", "микрофон", "симфония"], wordsEn: ["guitar", "piano", "drums", "violin", "choir", "tempo", "melody", "harmony", "album", "concert", "microphone", "symphony"] },
  { key: "sports", titleRu: "Спорт", titleEn: "Sports", themeTags: ["training", "competition", "team"], wordsRu: ["стадион", "вратарь", "судья", "марафон", "трофей", "ракетка", "спринт", "тренер", "защита", "атака", "эстафета", "чемпион"], wordsEn: ["stadium", "goalkeeper", "referee", "marathon", "trophy", "racket", "sprint", "coach", "defense", "attack", "relay", "champion"] },
  { key: "animals", titleRu: "Животные", titleEn: "Animals", themeTags: ["fauna", "wildlife", "species"], wordsRu: ["волк", "орел", "дельфин", "панда", "выдра", "сокол", "тигр", "носорог", "верблюд", "бобр", "коала", "рысь"], wordsEn: ["wolf", "eagle", "dolphin", "panda", "otter", "falcon", "tiger", "rhino", "camel", "beaver", "koala", "lynx"] },
  { key: "travel", titleRu: "Путешествия", titleEn: "Travel", themeTags: ["trip", "route", "journey"], wordsRu: ["паспорт", "багаж", "маршрут", "хостел", "аэропорт", "вокзал", "сувенир", "контроль", "посадка", "круиз", "экскурсия", "вылет"], wordsEn: ["passport", "luggage", "route", "hostel", "airport", "station", "souvenir", "checkpoint", "boarding", "cruise", "tour", "departure"] },
  { key: "science", titleRu: "Наука", titleEn: "Science", themeTags: ["research", "theory", "lab"], wordsRu: ["атом", "молекула", "гравитация", "гипотеза", "эксперимент", "квант", "нейрон", "генетика", "спектр", "реактор", "формула", "микроскоп"], wordsEn: ["atom", "molecule", "gravity", "hypothesis", "experiment", "quantum", "neuron", "genetics", "spectrum", "reactor", "formula", "microscope"] },
  { key: "history", titleRu: "История", titleEn: "History", themeTags: ["past", "era", "civilization"], wordsRu: ["империя", "династия", "летопись", "артефакт", "монумент", "революция", "договор", "архив", "королевство", "фараон", "легион", "ренессанс"], wordsEn: ["empire", "dynasty", "chronicle", "artifact", "monument", "revolution", "treaty", "archive", "kingdom", "pharaoh", "legion", "renaissance"] },
  { key: "art", titleRu: "Искусство", titleEn: "Art", themeTags: ["creative", "visual", "design"], wordsRu: ["холст", "портрет", "галерея", "скульптура", "палитра", "эскиз", "фреска", "выставка", "музей", "гравюра", "тушь", "акварель"], wordsEn: ["canvas", "portrait", "gallery", "sculpture", "palette", "sketch", "fresco", "exhibition", "museum", "engraving", "ink", "watercolor"] },
  { key: "weather", titleRu: "Погода", titleEn: "Weather", themeTags: ["climate", "forecast", "sky"], wordsRu: ["бриз", "град", "туман", "влажность", "засуха", "циклон", "метель", "рассвет", "закат", "гром", "морось", "муссон"], wordsEn: ["breeze", "hail", "fog", "humidity", "drought", "cyclone", "blizzard", "sunrise", "sunset", "thunder", "drizzle", "monsoon"] },
  { key: "finance", titleRu: "Финансы", titleEn: "Finance", themeTags: ["money", "market", "trade"], wordsRu: ["бюджет", "счет", "кредит", "дебет", "вклад", "акция", "дивиденд", "стартап", "выручка", "расход", "сбережения", "портфель"], wordsEn: ["budget", "account", "credit", "debit", "deposit", "stock", "dividend", "startup", "revenue", "expense", "savings", "portfolio"] },
  { key: "education", titleRu: "Образование", titleEn: "Education", themeTags: ["learning", "school", "study"], wordsRu: ["урок", "домашка", "экзамен", "лекция", "семинар", "кампус", "стипендия", "учебник", "программа", "тетрадь", "оценка", "курс"], wordsEn: ["lesson", "homework", "exam", "lecture", "seminar", "campus", "scholarship", "textbook", "program", "notebook", "grade", "course"] },
  { key: "medicine", titleRu: "Медицина", titleEn: "Medicine", themeTags: ["health", "treatment", "clinic"], wordsRu: ["диагноз", "терапия", "вакцина", "операция", "больница", "пульс", "аптека", "симптом", "анатомия", "восстановление", "доза", "палата"], wordsEn: ["diagnosis", "therapy", "vaccine", "surgery", "hospital", "pulse", "pharmacy", "symptom", "anatomy", "recovery", "dose", "ward"] },
  { key: "movies", titleRu: "Кино", titleEn: "Movies", themeTags: ["cinema", "screen", "story"], wordsRu: ["режиссер", "сценарий", "трейлер", "сцена", "актер", "камера", "премьера", "титры", "франшиза", "диалог", "костюм", "саундтрек"], wordsEn: ["director", "screenplay", "trailer", "scene", "actor", "camera", "premiere", "credits", "franchise", "dialogue", "costume", "soundtrack"] },
  { key: "literature", titleRu: "Литература", titleEn: "Literature", themeTags: ["books", "writing", "narrative"], wordsRu: ["роман", "поэма", "глава", "пролог", "эпилог", "метафора", "сюжет", "персонаж", "библиотека", "издатель", "рукопись", "антология"], wordsEn: ["novel", "poem", "chapter", "prologue", "epilogue", "metaphor", "plot", "character", "library", "publisher", "manuscript", "anthology"] },
  { key: "architecture", titleRu: "Архитектура", titleEn: "Architecture", themeTags: ["building", "urban", "design"], wordsRu: ["чертеж", "фасад", "фундамент", "небоскреб", "атриум", "коридор", "балкон", "арка", "кладка", "купол", "колонна", "павильон"], wordsEn: ["blueprint", "facade", "foundation", "skyscraper", "atrium", "corridor", "balcony", "arch", "masonry", "dome", "column", "pavilion"] },
  { key: "ocean", titleRu: "Море", titleEn: "Ocean", themeTags: ["marine", "water", "coast"], wordsRu: ["риф", "гавань", "течение", "прилив", "лагуна", "дно", "водоворот", "ракушка", "маяк", "якорь", "паром", "подлодка"], wordsEn: ["reef", "harbor", "current", "tide", "lagoon", "seabed", "whirlpool", "shell", "lighthouse", "anchor", "ferry", "submarine"] },
  { key: "gardening", titleRu: "Сад", titleEn: "Gardening", themeTags: ["plants", "soil", "growth"], wordsRu: ["саженец", "компост", "росток", "теплица", "обрезка", "мульча", "полив", "удобрение", "сад", "лопата", "изгородь", "лепесток"], wordsEn: ["sapling", "compost", "sprout", "greenhouse", "pruning", "mulch", "watering", "fertilizer", "garden", "shovel", "hedge", "petal"] },
  { key: "fashion", titleRu: "Мода", titleEn: "Fashion", themeTags: ["style", "clothing", "design"], wordsRu: ["подиум", "бутик", "портной", "ткань", "куртка", "кроссовки", "аксессуар", "винтаж", "кутюр", "узор", "гардероб", "силуэт"], wordsEn: ["runway", "boutique", "tailor", "fabric", "jacket", "sneakers", "accessory", "vintage", "couture", "pattern", "wardrobe", "silhouette"] },
  { key: "vehicles", titleRu: "Транспорт", titleEn: "Vehicles", themeTags: ["transport", "engine", "mobility"], wordsRu: ["седан", "мотоцикл", "грузовик", "трамвай", "метро", "дирижабль", "двигатель", "коробка", "тормоза", "магистраль", "гараж", "навигация"], wordsEn: ["sedan", "motorcycle", "truck", "tram", "subway", "airship", "engine", "gearbox", "brakes", "highway", "garage", "navigation"] },
  { key: "games", titleRu: "Игры", titleEn: "Games", themeTags: ["play", "strategy", "challenge"], wordsRu: ["квест", "головоломка", "босс", "спидран", "чекпоинт", "крафт", "инвентарь", "таблица", "песочница", "мультиплеер", "аркада", "кампания"], wordsEn: ["quest", "puzzle", "boss", "speedrun", "checkpoint", "crafting", "inventory", "leaderboard", "sandbox", "multiplayer", "arcade", "campaign"] },
  { key: "crafts", titleRu: "Ремесла", titleEn: "Crafts", themeTags: ["handmade", "workshop", "materials"], wordsRu: ["гончарство", "ткачество", "резьба", "оригами", "вязание", "вышивка", "керамика", "верстак", "лак", "стамеска", "станок", "бисер"], wordsEn: ["pottery", "weaving", "carving", "origami", "knitting", "embroidery", "ceramics", "workbench", "varnish", "chisel", "loom", "beads"] },
  { key: "mythology", titleRu: "Мифология", titleEn: "Mythology", themeTags: ["legend", "gods", "ancient"], wordsRu: ["оракул", "титан", "нимфа", "гидра", "пегас", "минотавр", "одиссея", "лабиринт", "храм", "пророчество", "герой", "громовержец"], wordsEn: ["oracle", "titan", "nymph", "hydra", "pegasus", "minotaur", "odyssey", "labyrinth", "temple", "prophecy", "hero", "thunderer"] },
];

export function normalizeLang(lang: string | null | undefined): Lang {
  return lang === "ru" ? "ru" : "en";
}

function getCategoryTitle(category: string, lang: Lang): string {
  const def = CATEGORY_DEFS.find(c => c.key === category);
  if (!def) return category;
  return lang === "ru" ? def.titleRu : def.titleEn;
}

function buildSeeds(lang: Lang): Seed[] {
  return CATEGORY_DEFS.flatMap(def =>
    (lang === "ru" ? def.wordsRu : def.wordsEn).map((text, index) => {
      return {
        text,
        category: def.key,
        tags: [...def.themeTags, text.slice(0, 4)],
        difficulty: index % 3,
      };
    })
  );
}

function buildAssociations(words: Word[]): void {
  const byTag = new Map<string, number[]>();
  for (const w of words) {
    for (const t of w.tags) {
      const arr = byTag.get(t) ?? [];
      arr.push(w.id);
      byTag.set(t, arr);
    }
  }

  const addUnique = (list: number[], selfId: number, otherId: number) => {
    if (otherId === selfId || list.includes(otherId)) return;
    list.push(otherId);
  };

  const byCat = new Map<string, number[]>();
  for (const w of words) {
    const arr = byCat.get(w.category) ?? [];
    arr.push(w.id);
    byCat.set(w.category, arr);
  }

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const assoc: number[] = [];

    if (i > 0 && words[i - 1].category === w.category)
      addUnique(assoc, w.id, words[i - 1].id);
    if (i + 1 < words.length && words[i + 1].category === w.category)
      addUnique(assoc, w.id, words[i + 1].id);
    if (i > 1 && words[i - 2].category === w.category)
      addUnique(assoc, w.id, words[i - 2].id);
    if (i + 2 < words.length && words[i + 2].category === w.category)
      addUnique(assoc, w.id, words[i + 2].id);

    for (const t of w.tags) {
      const group = byTag.get(t) ?? [];
      for (const oid of group) addUnique(assoc, w.id, oid);
    }

    const peers = byCat.get(w.category) ?? [];
    for (const oid of peers) addUnique(assoc, w.id, oid);

    const bridge = (i * 7 + 13) % words.length;
    addUnique(assoc, w.id, words[bridge].id);
    const bridge2 = (i * 11 + 29) % words.length;
    addUnique(assoc, w.id, words[bridge2].id);
    const bridge3 = (i * 3 + 41) % words.length;
    addUnique(assoc, w.id, words[bridge3].id);

    w.associations = assoc.slice(0, 22);
  }
}

function buildWords(lang: Lang): Word[] {
  const seeds = buildSeeds(lang);
  const list: Word[] = seeds.map((s, id) => ({
    id,
    text: s.text,
    category: s.category,
    associations: [],
    tags: [...s.tags],
    difficulty: s.difficulty,
    wordKind: "normal" as const,
  }));
  buildAssociations(list);
  return list;
}

const WORDS_BY_LANG: Record<Lang, Word[]> = {
  ru: buildWords("ru"),
  en: buildWords("en"),
};

export function getWordsForLang(lang: string): Word[] {
  const key = normalizeLang(lang);
  return WORDS_BY_LANG[key].map(w => ({
    ...w,
    associations: [...w.associations],
    tags: [...w.tags],
  }));
}

export function localizeWord(word: Word, lang: string): Word {
  const key = normalizeLang(lang);
  if (word.wordKind === "category_ace") {
    return {
      ...word,
      text: getCategoryTitle(word.category, key),
    };
  }
  const src = WORDS_BY_LANG[key][word.id];
  if (!src) return word;
  return {
    ...word,
    text: src.text,
    tags: [...src.tags],
  };
}

const WORDS_PER_CATEGORY_FOR_ACES_MODE = 10;
const MIN_CATEGORY_COUNT = 4;
const MAX_CATEGORY_COUNT = 6;

function shuffleWords<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Колода для режима «тузы категорий»: N обычных слов на тему + 4 туза.
 */
export function buildCategoryAcesCardWords(baseLexicon: Word[], lang: Lang = "ru"): {
  wordsForCards: Word[];
  aceWords: Word[];
  categoryWordCounts: Record<string, number>;
} {
  const lex = baseLexicon.filter(w => w.wordKind !== "category_ace");
  const byCat = new Map<string, Word[]>();
  for (const w of lex) {
    const arr = byCat.get(w.category) ?? [];
    arr.push(w);
    byCat.set(w.category, arr);
  }

  const picked: Word[] = [];
  const counts: Record<string, number> = {};
  const categories = shuffleWords(Array.from(byCat.keys())).slice(
    0,
    MIN_CATEGORY_COUNT + Math.floor(Math.random() * (MAX_CATEGORY_COUNT - MIN_CATEGORY_COUNT + 1))
  );

  for (const cat of categories) {
    const pool = byCat.get(cat) ?? [];
    const slice = shuffleWords(pool).slice(0, WORDS_PER_CATEGORY_FOR_ACES_MODE);
    picked.push(...slice);
    counts[cat] = slice.length;
  }

  const aceWords: Word[] = categories.map((cat, i) => ({
    id: 900000 + i,
    text: getCategoryTitle(cat, lang),
    category: cat,
    associations: [],
    tags: [],
    difficulty: 0,
    wordKind: "category_ace",
  }));

  return { wordsForCards: picked, aceWords, categoryWordCounts: counts };
}

export const words: Word[] = getWordsForLang("ru");
