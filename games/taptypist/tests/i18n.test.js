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

  it("getLangFromDict", () => {
    expect(getLangFromDict(loadLocale("ru"))).toBe("ru");
    expect(getLangFromDict(loadLocale("en"))).toBe("en");
  });
});
