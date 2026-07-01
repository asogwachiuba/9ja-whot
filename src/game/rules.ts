import { Card, GameState } from './types';

/** The card currently showing on top of the discard pile. */
export function topCard(state: Pick<GameState, 'discardPile'>): Card | undefined {
  return state.discardPile[state.discardPile.length - 1];
}

/**
 * Whether `card` may legally be played given the current state.
 *
 * Rules applied (standard Naija):
 * - When a Pick-Two penalty is pending, only another 2 may be played (stacking).
 * - A Whot (20) is wild and can always be played otherwise.
 * - When a shape has been "called" via a Whot, the next card must match it.
 * - Otherwise a card matches by shape or by number with the top card.
 */
export function canPlay(
  card: Card,
  state: Pick<GameState, 'discardPile' | 'calledShape' | 'pendingDraw'>
): boolean {
  if (state.pendingDraw > 0) {
    return card.number === 2;
  }
  if (card.shape === 'whot') return true;
  if (state.calledShape) {
    return card.shape === state.calledShape;
  }
  const top = topCard(state);
  if (!top) return true;
  return card.shape === top.shape || card.number === top.number;
}

/** True if the player has at least one legal move available. */
export function hasPlayableCard(
  hand: readonly Card[],
  state: Pick<GameState, 'discardPile' | 'calledShape' | 'pendingDraw'>
): boolean {
  return hand.some((c) => canPlay(c, state));
}

export interface CardEffect {
  /** Card 1: the player immediately plays again. */
  repeatTurn?: boolean;
  /** Card 2: add this many cards to the pending Pick-Two penalty. */
  addDraw?: number;
  /** Card 8: skip this many players after the current one. */
  skip?: number;
  /** Card 14: every other player draws one card. */
  generalMarket?: boolean;
  /** Card 20: wild card, player must call a shape. */
  wild?: boolean;
}

/** Maps a played card to its special-command effect (standard Naija rules). */
export function effectOf(card: Card): CardEffect {
  if (card.shape === 'whot') return { wild: true };
  switch (card.number) {
    case 1:
      return { repeatTurn: true };
    case 2:
      return { addDraw: 2 };
    case 8:
      return { skip: 1 };
    case 14:
      // General Market: everyone else draws one, then the player plays again
      // and must continue with the same shape (or another 14) or go to market.
      return { generalMarket: true, repeatTurn: true };
    default:
      return {};
  }
}

/**
 * Computes the uid whose turn is `step` seats away from `fromUid`.
 * `step` of 1 is the immediate next player; 2 skips one player; etc.
 */
export function nextTurn(
  fromUid: string,
  turnOrder: readonly string[],
  direction: 1 | -1,
  step = 1
): string {
  const idx = turnOrder.indexOf(fromUid);
  const n = turnOrder.length;
  const next = (((idx + direction * step) % n) + n) % n;
  return turnOrder[next];
}

/** Sum of card face values, used for end-of-round scoring. */
export function handScore(hand: readonly Card[]): number {
  return hand.reduce((sum, c) => sum + c.number, 0);
}
