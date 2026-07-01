export type Shape = 'circle' | 'triangle' | 'cross' | 'square' | 'star' | 'whot';

export interface Card {
  id: string; // unique, e.g. "circle-7" or "whot-20-2"
  shape: Shape;
  number: number; // whot cards use 20
}

export interface PlayerInfo {
  uid: string;
  name: string;
  handCount: number;
  connected: boolean;
  saidLastCard: boolean;
}

export type GameStatus = 'waiting' | 'playing' | 'finished';

export interface GameState {
  roomCode: string;
  hostUid: string;
  status: GameStatus;
  players: Record<string, PlayerInfo>;
  turnOrder: string[]; // uids in seating order
  currentTurn: string; // uid whose turn it is
  direction: 1 | -1;
  drawPile: Card[];
  discardPile: Card[]; // top card is the last element
  calledShape: Shape | null; // set when a Whot (20) is played
  pendingDraw: number; // accumulated Pick-Two penalty
  winner: string | null;
  scores: Record<string, number>; // rounds won, keyed by uid (persists across rounds)
  lastAction: string; // human readable log of the most recent action
  createdAt: number;
}

// The shapes a Whot caller is allowed to request (everything except whot itself).
export const CALLABLE_SHAPES: Exclude<Shape, 'whot'>[] = [
  'circle',
  'triangle',
  'cross',
  'square',
  'star',
];
