import en from "./locales/en.json";
import ru from "./locales/ru.json";

const cache = { en, ru };

export function loadLocale(lang) {
  const key = lang === "ru" ? "ru" : "en";
  return cache[key];
}

/**
 * @param {Record<string, string>} dict
 * @param {string} id
 * @param {Record<string, string | number>} [vars] — подстановки вида «текст {key}» → vars.key
 */
export function t(dict, id, vars) {
  let s = (dict && dict[id]) || id;
  if (vars && typeof s === "string") {
    for (const [k, v] of Object.entries(vars)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

export function applyDom(dict, root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const id = el.getAttribute("data-i18n");
    el.textContent = t(dict, id);
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const id = el.getAttribute("data-i18n-placeholder");
    el.setAttribute("placeholder", t(dict, id));
  });
  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const id = el.getAttribute("data-i18n-title");
    el.setAttribute("title", t(dict, id));
  });
}

export function getLangFromDict(dict) {
  return dict?.meta?.lang === "ru" ? "ru" : "en";
}
