import { describe, expect, it } from "vitest";
import type { PlayingCard, Suit } from "../entities/PlayingCard";
import { FOUNDATION_SUITS } from "../entities/PlayingCard";
import { findFirstPlayingHint } from "../features/playingHints";
import type { PlayingGameState } from "./klondike";
import {
  canAutoFinish,
  checkPlayingWin,
  drawFromPlayingDeck,
  findFoundationFor,
  initKlondike,
  isFreshDeal,
  movePlayingStack,
} from "./klondike";

const card = (suit: Suit, rank: number, isOpen = true): PlayingCard => ({
  id: `${suit}-${rank}`,
  suit,
  rank,
  isOpen,
});
const run = (suit: Suit, upTo: number) =>
  Array.from({ length: upTo }, (_, i) => card(suit, i + 1));

const board = (patch: Partial<PlayingGameState>): PlayingGameState => ({
  tableau: [[], [], [], [], [], [], []],
  deck: [],
  waste: [],
  foundations: [[], [], [], []],
  ...patch,
});

const T = (column: number) => ({ kind: "tableau" as const, column });
const F = (index: number) => ({ kind: "foundation" as const, index });
const W = { kind: "waste" as const };

describe("раздача", () => {
  it("52 разные карты, открыты только верхние", () => {
    const s = initKlondike(3);
    const all = [...s.tableau.flat(), ...s.deck];
    expect(new Set(all.map(c => `${c.suit}${c.rank}`)).size).toBe(52);
    expect(all.filter(c => c.isOpen)).toHaveLength(7);
    expect(s.drawCount).toBe(3);
    expect(isFreshDeal(s)).toBe(true);
    expect(isFreshDeal(drawFromPlayingDeck(s)!)).toBe(false);
  });
});

describe("колода", () => {
  const deck = [1, 2, 3, 4].map(rank => card("clubs", rank, false));

  it("без режима (старое сохранение) сдаёт по одной", () => {
    expect(drawFromPlayingDeck(board({ deck }))!.waste.map(c => c.rank)).toEqual([4]);
  });

  it("по три: сверху третья карта, остаток сдаётся целиком, сброс возвращается в том же порядке", () => {
    const first = drawFromPlayingDeck(board({ deck, drawCount: 3 }))!;
    expect(first.waste.map(c => c.rank)).toEqual([4, 3, 2]);
    const second = drawFromPlayingDeck(first)!;
    expect(second.waste.map(c => c.rank)).toEqual([4, 3, 2, 1]);
    const recycled = drawFromPlayingDeck(second)!;
    expect(recycled.deck).toEqual(deck);
    expect(recycled.drawCount).toBe(3);
  });

  it("пустые колода и сброс: хода нет", () => {
    expect(drawFromPlayingDeck(board({}))).toBeNull();
  });
});

describe("переносы", () => {
  it("в колонку: чужой цвет и на ранг ниже, стопка целиком, закрытая карта открывается", () => {
    const s = board({
      tableau: [
        [card("clubs", 2, false), card("hearts", 8), card("spades", 7)],
        [card("spades", 9)],
        [card("hearts", 9)],
        [],
        [],
        [],
        [],
      ],
    });
    const next = movePlayingStack(s, T(0), 1, T(1))!;
    expect(next.tableau[1].map(c => c.rank)).toEqual([9, 8, 7]);
    expect(next.tableau[0][0].isOpen).toBe(true);
    expect(movePlayingStack(s, T(0), 1, T(2))).toBeNull();
    expect(movePlayingStack(s, T(0), 1, T(3))).toBeNull();
    expect(movePlayingStack(s, T(0), 0, T(1))).toBeNull();
  });

  it("в пустую колонку идёт только король", () => {
    expect(movePlayingStack(board({ waste: [card("clubs", 13)] }), W, undefined, T(0))).not.toBeNull();
    expect(movePlayingStack(board({ waste: [card("clubs", 12)] }), W, undefined, T(0))).toBeNull();
  });

  it("из дома в колонку уходит верхняя карта, в другой дом нельзя", () => {
    const s = board({
      foundations: [run("spades", 3), [], [], []],
      tableau: [[card("hearts", 4)], [card("clubs", 4)], [], [], [], [], []],
    });
    const next = movePlayingStack(s, F(0), undefined, T(0))!;
    expect(next.foundations[0].map(c => c.rank)).toEqual([1, 2]);
    expect(next.tableau[0].map(c => c.rank)).toEqual([4, 3]);
    expect(movePlayingStack(s, F(0), undefined, T(1))).toBeNull();
    expect(movePlayingStack(s, F(0), undefined, F(1))).toBeNull();
    expect(movePlayingStack(s, F(1), undefined, T(0))).toBeNull();
    expect(s.foundations[0]).toHaveLength(3);
  });

  it("двойное нажатие находит дом своей масти", () => {
    const s = board({
      waste: [card("hearts", 2)],
      foundations: [[], run("hearts", 1), [], []],
      tableau: [[card("spades", 2)], [], [], [], [], [], []],
    });
    expect(findFoundationFor(s, W)).toEqual(F(1));
    expect(findFoundationFor(s, T(0))).toBeNull();
    expect(findFoundationFor(s, T(1))).toBeNull();
  });
});

describe("автосбор", () => {
  it("доступен, только когда всё открыто", () => {
    const tableau = [[card("spades", 13)], [], [], [], [], [], []];
    expect(canAutoFinish(board({ tableau }))).toBe(true);
    expect(canAutoFinish(board({ tableau, waste: [card("clubs", 1)] }))).toBe(false);
    expect(canAutoFinish(board({ tableau, deck: [card("clubs", 1, false)] }))).toBe(false);
    expect(canAutoFinish(board({ tableau: [[card("spades", 13, false)]] }))).toBe(false);
    expect(canAutoFinish(board({}))).toBe(false);
  });
});

describe("подсказка", () => {
  it("не возвращает карту из дома и сообщает, что полезных ходов нет", () => {
    const s = board({
      foundations: [run("spades", 3), [], [], []],
      tableau: [[card("hearts", 4)], [], [], [], [], [], []],
    });
    expect(movePlayingStack(s, F(0), undefined, T(0))).not.toBeNull();
    expect(findFirstPlayingHint(s)).toBeNull();
  });

  it("зовёт к колоде, только если там есть полезная карта", () => {
    const useless = [card("clubs", 5, false), card("clubs", 6, false)];
    expect(findFirstPlayingHint(board({ deck: useless }))).toBeNull();
    const deck = [card("clubs", 1, false), ...useless];
    expect(findFirstPlayingHint(board({ deck }))).toEqual({ type: "draw" });
    // При сдаче по три сверху окажется туз, а не то, что над ним.
    expect(findFirstPlayingHint(board({ deck, drawCount: 3 }))).toEqual({ type: "draw" });
    const buried = [...useless, card("clubs", 1, false)];
    expect(findFirstPlayingHint(board({ deck: buried, drawCount: 3 }))).toBeNull();
  });

  it.each([1, 3] as const)("не ходит по кругу, сдача по %i", drawCount => {
    let wins = 0;
    for (let game = 0; game < 60; game++) {
      let s = initKlondike(drawCount);
      let steps = 0;
      for (; steps < 1500; steps++) {
        const hint = findFirstPlayingHint(s);
        if (!hint) break;
        const next =
          hint.type === "draw"
            ? drawFromPlayingDeck(s)
            : movePlayingStack(s, hint.from, hint.fromTableauStart, hint.to);
        expect(next).not.toBeNull();
        s = next!;
      }
      expect(steps).toBeLessThan(1500);
      if (checkPlayingWin(s)) wins++;
    }
    expect(wins).toBeGreaterThan(0);
  });
});

it("победа: все масти собраны", () => {
  expect(
    checkPlayingWin(board({ foundations: FOUNDATION_SUITS.map(suit => run(suit, 13)) }))
  ).toBe(true);
});
