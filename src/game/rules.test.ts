import { describe, expect, it } from 'vitest';
import { Card } from './types';
import { canPlay, effectOf, handScore, hasPlayableCard, nextTurn, topCard } from './rules';

const card = (shape: Card['shape'], number: number): Card => ({
  id: `${shape}-${number}`,
  shape,
  number,
});

const baseState = {
  discardPile: [card('circle', 7)],
  calledShape: null as Card['shape'] | null,
  pendingDraw: 0,
};

describe('topCard', () => {
  it('returns the last card of the discard pile', () => {
    expect(topCard({ discardPile: [card('star', 1), card('square', 5)] })).toEqual(
      card('square', 5)
    );
  });
});

describe('canPlay', () => {
  it('allows matching by shape', () => {
    expect(canPlay(card('circle', 2), baseState)).toBe(true);
  });

  it('allows matching by number', () => {
    expect(canPlay(card('star', 7), baseState)).toBe(true);
  });

  it('rejects a card matching neither shape nor number', () => {
    expect(canPlay(card('square', 13), baseState)).toBe(false);
  });

  it('treats Whot (20) as wild', () => {
    expect(canPlay(card('whot', 20), baseState)).toBe(true);
  });

  it('forces the called shape after a Whot', () => {
    const state = { ...baseState, calledShape: 'triangle' as const };
    expect(canPlay(card('triangle', 13), state)).toBe(true);
    expect(canPlay(card('circle', 7), state)).toBe(false);
    expect(canPlay(card('whot', 20), state)).toBe(true);
  });

  it('only allows stacking a 2 when a Pick-Two penalty is pending', () => {
    const state = { ...baseState, pendingDraw: 2 };
    expect(canPlay(card('circle', 2), state)).toBe(true);
    expect(canPlay(card('square', 2), state)).toBe(true);
    expect(canPlay(card('circle', 7), state)).toBe(false);
    expect(canPlay(card('whot', 20), state)).toBe(false);
  });
});

describe('hasPlayableCard', () => {
  it('detects when at least one card is playable', () => {
    expect(hasPlayableCard([card('square', 13), card('circle', 1)], baseState)).toBe(true);
  });

  it('detects when no card is playable', () => {
    expect(hasPlayableCard([card('square', 13), card('star', 4)], baseState)).toBe(false);
  });
});

describe('effectOf', () => {
  it('maps command cards to their effects', () => {
    expect(effectOf(card('circle', 1))).toEqual({ repeatTurn: true });
    expect(effectOf(card('circle', 2))).toEqual({ addDraw: 2 });
    expect(effectOf(card('circle', 8))).toEqual({ skip: 1 });
    expect(effectOf(card('circle', 14))).toEqual({ generalMarket: true, repeatTurn: true });
    expect(effectOf(card('whot', 20))).toEqual({ wild: true });
  });

  it('returns no effect for ordinary cards', () => {
    expect(effectOf(card('circle', 7))).toEqual({});
    expect(effectOf(card('star', 4))).toEqual({});
  });
});

describe('nextTurn', () => {
  const order = ['a', 'b', 'c', 'd'];

  it('advances to the next player', () => {
    expect(nextTurn('a', order, 1)).toBe('b');
    expect(nextTurn('d', order, 1)).toBe('a');
  });

  it('skips players with a larger step', () => {
    expect(nextTurn('a', order, 1, 2)).toBe('c');
    expect(nextTurn('c', order, 1, 2)).toBe('a');
  });

  it('respects reverse direction', () => {
    expect(nextTurn('a', order, -1)).toBe('d');
  });
});

describe('handScore', () => {
  it('sums face values', () => {
    expect(handScore([card('circle', 7), card('whot', 20), card('star', 3)])).toBe(30);
  });
});
