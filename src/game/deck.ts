import { Card, Shape } from './types';

// The irregular Naija Whot number sets per shape. There is no 6 or 9.
const NUMBERS: Record<Exclude<Shape, 'whot'>, number[]> = {
  circle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  triangle: [1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14],
  cross: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  square: [1, 2, 3, 5, 7, 10, 11, 13, 14],
  star: [1, 2, 3, 4, 5, 7, 8],
};

export const WHOT_COUNT = 5;

/** Builds a full 54-card Whot deck (49 shape cards + 5 Whot wildcards). */
export function buildDeck(): Card[] {
  const deck: Card[] = [];
  (Object.keys(NUMBERS) as Array<Exclude<Shape, 'whot'>>).forEach((shape) => {
    for (const n of NUMBERS[shape]) {
      deck.push({ id: `${shape}-${n}`, shape, number: n });
    }
  });
  for (let i = 0; i < WHOT_COUNT; i++) {
    deck.push({ id: `whot-20-${i}`, shape: 'whot', number: 20 });
  }
  return deck;
}

/** Returns a new shuffled copy of the given array (Fisher-Yates). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
