import { describe, expect, it } from 'vitest';
import { buildDeck, shuffle } from './deck';

describe('buildDeck', () => {
  const deck = buildDeck();

  it('has exactly 54 cards', () => {
    expect(deck).toHaveLength(54);
  });

  it('has 5 Whot wildcards numbered 20', () => {
    const whots = deck.filter((c) => c.shape === 'whot');
    expect(whots).toHaveLength(5);
    expect(whots.every((c) => c.number === 20)).toBe(true);
  });

  it('has 49 shape cards', () => {
    expect(deck.filter((c) => c.shape !== 'whot')).toHaveLength(49);
  });

  it('contains no 6 or 9', () => {
    expect(deck.some((c) => c.number === 6 || c.number === 9)).toBe(false);
  });

  it('gives every shape card a unique id', () => {
    const shapeCards = deck.filter((c) => c.shape !== 'whot');
    const ids = new Set(shapeCards.map((c) => c.id));
    expect(ids.size).toBe(shapeCards.length);
  });

  it('respects the irregular per-shape number sets', () => {
    const stars = deck.filter((c) => c.shape === 'star').map((c) => c.number);
    expect(stars.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 7, 8]);
    const crosses = deck.filter((c) => c.shape === 'cross').map((c) => c.number);
    expect(crosses.sort((a, b) => a - b)).toEqual([1, 2, 3, 5, 7, 10, 11, 13, 14]);
  });
});

describe('shuffle', () => {
  it('keeps the same multiset of cards', () => {
    const deck = buildDeck();
    const shuffled = shuffle(deck);
    expect(shuffled).toHaveLength(deck.length);
    expect(new Set(shuffled.map((c) => c.id))).toEqual(new Set(deck.map((c) => c.id)));
  });

  it('does not mutate the input array', () => {
    const deck = buildDeck();
    const copy = [...deck];
    shuffle(deck);
    expect(deck).toEqual(copy);
  });
});
