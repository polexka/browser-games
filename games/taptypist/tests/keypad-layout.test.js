import { describe, expect, it } from "vitest";
import {
  layoutForLang,
  normalizeChar,
  charAllowed,
  LAYOUT_EN,
  LAYOUT_RU,
} from "@game/keypad-layout.js";

describe("keypad-layout", () => {
  it("layoutForLang", () => {
    expect(layoutForLang("ru")).toBe(LAYOUT_RU);
    expect(layoutForLang("en")).toBe(LAYOUT_EN);
    expect(layoutForLang("xx")).toBe(LAYOUT_EN);
  });

  it("normalizeChar: нижний регистр; ё остаётся ё", () => {
    expect(normalizeChar("Ё", "ru")).toBe("ё");
    expect(normalizeChar("ё", "ru")).toBe("ё");
    expect(normalizeChar("A", "en")).toBe("a");
  });

  it("charAllowed: пробел и буквы из раскладки", () => {
    expect(charAllowed(" ", "en")).toBe(true);
    expect(charAllowed("a", "en")).toBe(true);
    expect(charAllowed("я", "ru")).toBe(true);
    expect(charAllowed(".", "ru")).toBe(true);
  });

  it("charAllowed: недопустимые символы", () => {
    expect(charAllowed("@", "en")).toBe(false);
    expect(charAllowed(";", "ru")).toBe(false);
    expect(charAllowed("", "en")).toBe(false);
    expect(charAllowed("\n", "en")).toBe(false);
    expect(charAllowed("—", "ru")).toBe(false);
  });
});
