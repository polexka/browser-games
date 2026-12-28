import { describe, expect, it } from "vitest";
import { loadLocale, t, getLangFromDict } from "../src/i18n.js";

describe("i18n", () => {
  it("loadLocale en/ru", () => {
    expect(loadLocale("en").appTitle).toBe("TapTypist");
    expect(loadLocale("ru").meta.lang).toBe("ru");
    expect(loadLocale("fr").meta.lang).toBe("en");
  });

  it("t подставляет переменные", () => {
    const dict = loadLocale("en");
    expect(t(dict, "bestScoreMenu", { score: 42 })).toContain("42");
  });

  it("t возвращает id при отсутствии ключа", () => {
    expect(t(loadLocale("en"), "missingKey_xyz")).toBe("missingKey_xyz");
  });

  it("в обоих языках одни и те же ключи и подстановки", () => {
    const vars = (s) => (typeof s === "string" ? (s.match(/\{\w+\}/g) || []).sort() : []);
    const en = loadLocale("en");
    const ru = loadLocale("ru");
    expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en)) expect(vars(ru[key]), key).toEqual(vars(en[key]));
  });

  it("getLangFromDict", () => {
    expect(getLangFromDict(loadLocale("ru"))).toBe("ru");
    expect(getLangFromDict(loadLocale("en"))).toBe("en");
  });
});
