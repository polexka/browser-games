import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en.json";
import ru from "./ru.json";

const LANG_STORAGE_KEY = "ws_lang";

export function getPreferredLang(): string | null {
  try {
    const value = window.localStorage.getItem(LANG_STORAGE_KEY);
    return value === "ru" || value === "en" ? value : null;
  } catch {
    return null;
  }
}

/** Сохранённый выбор игрока, иначе язык браузера: русский или английский. */
export function getInitialLang(): string {
  return getPreferredLang() ?? (/^ru\b/i.test(navigator.language) ? "ru" : "en");
}

export function setPreferredLang(lang: string): void {
  if (lang !== "ru" && lang !== "en") return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Хранилище недоступно: выбор действует до перезагрузки.
  }
}

export const initI18n = (lang: string) => {
  return i18n
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        ru: { translation: ru },
      },
      lng: lang,
      fallbackLng: "en",
      interpolation: {
        escapeValue: false,
      },
    });
};

export default i18n;