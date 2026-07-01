import { arrayUnion, doc, getDoc, runTransaction, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { buildDeck, shuffle } from '../game/deck';
import { canPlay, effectOf, nextTurn } from '../game/rules';
import { Card, GameState, PlayerInfo, Shape } from '../game/types';

export const HAND_SIZE = 5;
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars
const ROOM_CODE_LENGTH = 4;

function roomRef(code: string) {
  return doc(db, 'rooms', code);
}
function handRef(code: string, uid: string) {
  return doc(db, 'rooms', code, 'hands', uid);
}

interface HandDoc {
  cards: Card[];
}

function makePlayer(uid: string, name: string): PlayerInfo {
  return { uid, name, handCount: 0, connected: true, saidLastCard: false };
}

function randomCode(): string {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

/**
 * Draws `count` cards from the draw pile, reshuffling the discard pile (minus
 * its top card) back into the draw pile when it runs dry. Pure helper.
 */
function takeCards(
  drawPile: Card[],
  discardPile: Card[],
  count: number
): { taken: Card[]; drawPile: Card[]; discardPile: Card[] } {
  let draw = [...drawPile];
  let discard = [...discardPile];
  const taken: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (draw.length === 0) {
      if (discard.length <= 1) break; // nothing left to reshuffle
      const top = discard[discard.length - 1];
      draw = shuffle(discard.slice(0, -1));
      discard = [top];
    }
    const card = draw.pop();
    if (card) taken.push(card);
  }
  return { taken, drawPile: draw, discardPile: discard };
}

/** Creates a new room owned by `uid` and returns its code. */
export async function createRoom(uid: string, name: string): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode();
    const ref = roomRef(code);
    const existing = await getDoc(ref);
    if (existing.exists()) continue;

    const game: GameState = {
      roomCode: code,
      hostUid: uid,
      status: 'waiting',
      players: { [uid]: makePlayer(uid, name) },
      turnOrder: [uid],
      currentTurn: uid,
      direction: 1,
      drawPile: [],
      discardPile: [],
      calledShape: null,
      pendingDraw: 0,
      winner: null,
      scores: { [uid]: 0 },
      lastAction: `${name} created the room`,
      createdAt: Date.now(),
    };
    await setDoc(ref, game);
    await setDoc(handRef(code, uid), { cards: [] } satisfies HandDoc);
    return code;
  }
  throw new Error('Could not generate a unique room code, please try again.');
}

/** Adds `uid` to an existing waiting room (or re-marks them connected). */
export async function joinRoom(code: string, uid: string, name: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) throw new Error('Room not found. Check the code.');
    const game = snap.data() as GameState;

    if (game.players[uid]) {
      tx.update(roomRef(code), { [`players.${uid}.connected`]: true });
      return;
    }
    if (game.status !== 'waiting') {
      throw new Error('That game has already started.');
    }
    if (game.turnOrder.length >= MAX_PLAYERS) {
      throw new Error('Room is full.');
    }

    tx.set(handRef(code, uid), { cards: [] } satisfies HandDoc);
    tx.update(roomRef(code), {
      [`players.${uid}`]: makePlayer(uid, name),
      [`scores.${uid}`]: game.scores?.[uid] ?? 0,
      turnOrder: [...game.turnOrder, uid],
      lastAction: `${name} joined`,
    });
  });
}

/** Host-only: shuffles, deals, and starts the game. */
export async function startGame(code: string, uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) throw new Error('Room not found.');
    const game = snap.data() as GameState;

    if (game.hostUid !== uid) throw new Error('Only the host can start the game.');
    if (game.status !== 'waiting') throw new Error('Game already started.');
    if (game.turnOrder.length < MIN_PLAYERS) {
      throw new Error(`Need at least ${MIN_PLAYERS} players to start.`);
    }

    let deck = shuffle(buildDeck());
    const hands: Record<string, Card[]> = {};
    for (const playerUid of game.turnOrder) {
      hands[playerUid] = deck.slice(0, HAND_SIZE);
      deck = deck.slice(HAND_SIZE);
    }

    // Flip the first ordinary (non-command) card to start the pile.
    const isOrdinary = (c: Card) =>
      c.shape !== 'whot' && ![1, 2, 8, 14].includes(c.number);
    let starterIdx = deck.findIndex(isOrdinary);
    if (starterIdx === -1) starterIdx = 0; // extreme fallback
    const starter = deck[starterIdx];
    deck.splice(starterIdx, 1);

    const players = { ...game.players };
    for (const playerUid of game.turnOrder) {
      players[playerUid] = {
        ...players[playerUid],
        handCount: hands[playerUid].length,
        saidLastCard: false,
      };
      tx.set(handRef(code, playerUid), { cards: hands[playerUid] } satisfies HandDoc);
    }

    tx.update(roomRef(code), {
      status: 'playing',
      players,
      drawPile: deck,
      discardPile: [starter],
      currentTurn: game.turnOrder[0],
      calledShape: null,
      pendingDraw: 0,
      winner: null,
      lastAction: 'Game started. Good luck!',
    });
  });
}

/**
 * Plays `card` from the current player's hand. `calledShape` is required when
 * the card is a Whot (20). Applies all special-card effects.
 */
export async function playCard(
  code: string,
  uid: string,
  card: Card,
  calledShape?: Shape
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) throw new Error('Room not found.');
    const game = snap.data() as GameState;

    if (game.status !== 'playing') throw new Error('Game is not in progress.');
    if (game.currentTurn !== uid) throw new Error('It is not your turn.');

    const handSnap = await tx.get(handRef(code, uid));
    const hand = (handSnap.data() as HandDoc | undefined)?.cards ?? [];
    if (!hand.some((c) => c.id === card.id)) {
      throw new Error('You do not have that card.');
    }
    if (!canPlay(card, game)) throw new Error('You cannot play that card now.');

    const effect = effectOf(card);
    if (effect.wild && (!calledShape || calledShape === 'whot')) {
      throw new Error('You must call a shape when playing a Whot.');
    }

    // Everyone except the player draws one when General Market (14) is played.
    const others = game.turnOrder.filter((u) => u !== uid);

    // --- All reads done; begin computing the new state. ---
    let drawPile = [...game.drawPile];
    let discardPile = [...game.discardPile, card];
    const players = { ...game.players };

    const newHand = hand.filter((c) => c.id !== card.id);
    players[uid] = {
      ...players[uid],
      handCount: newHand.length,
      saidLastCard: newHand.length <= 1 ? players[uid].saidLastCard : false,
    };

    const calledShapeNext: Shape | null = effect.wild ? calledShape! : null;
    const pendingDrawNext = card.number === 2 ? game.pendingDraw + 2 : 0;

    let log = `${players[uid].name} played ${describe(card)}`;

    if (effect.generalMarket) {
      for (const u of others) {
        const res = takeCards(drawPile, discardPile, 1);
        drawPile = res.drawPile;
        discardPile = res.discardPile;
        if (res.taken.length === 0) continue; // market and discard exhausted
        // Append without reading the (private) hand: arrayUnion needs only
        // write access, so opponents' hands stay unreadable per the rules.
        tx.update(handRef(code, u), { cards: arrayUnion(...res.taken) });
        players[u] = {
          ...players[u],
          handCount: players[u].handCount + res.taken.length,
        };
      }
      log += ' (general market)';
    }

    // Decide who plays next.
    let nextUid: string;
    if (newHand.length === 0) {
      nextUid = uid; // game is over; value unused
    } else if (effect.repeatTurn) {
      nextUid = uid;
      log += ' and goes again';
    } else if (effect.skip) {
      nextUid = nextTurn(uid, game.turnOrder, game.direction, 1 + effect.skip);
      log += ' (suspension)';
    } else {
      nextUid = nextTurn(uid, game.turnOrder, game.direction, 1);
    }

    if (effect.wild) log += ` and called ${calledShapeNext}`;
    if (card.number === 2) log += ` (pick ${pendingDrawNext})`;

    const winner = newHand.length === 0 ? uid : null;

    const updates: Record<string, unknown> = {
      players,
      drawPile,
      discardPile,
      calledShape: calledShapeNext,
      pendingDraw: pendingDrawNext,
      currentTurn: winner ? uid : nextUid,
      status: winner ? 'finished' : 'playing',
      winner,
      lastAction: winner ? `${players[uid].name} wins!` : log,
    };
    if (winner) {
      updates[`scores.${uid}`] = (game.scores?.[uid] ?? 0) + 1;
    }

    tx.set(handRef(code, uid), { cards: newHand } satisfies HandDoc);
    tx.update(roomRef(code), updates);
  });
}

/**
 * Current player draws from the market. Draws the accumulated Pick-Two penalty
 * if one is pending, otherwise a single card, then passes the turn on.
 */
export async function drawCard(code: string, uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) throw new Error('Room not found.');
    const game = snap.data() as GameState;

    if (game.status !== 'playing') throw new Error('Game is not in progress.');
    if (game.currentTurn !== uid) throw new Error('It is not your turn.');

    const handSnap = await tx.get(handRef(code, uid));
    const hand = (handSnap.data() as HandDoc | undefined)?.cards ?? [];

    const count = game.pendingDraw > 0 ? game.pendingDraw : 1;
    const res = takeCards(game.drawPile, game.discardPile, count);
    const newHand = [...hand, ...res.taken];

    const players = { ...game.players };
    players[uid] = { ...players[uid], handCount: newHand.length, saidLastCard: false };

    const nextUid = nextTurn(uid, game.turnOrder, game.direction, 1);
    const drewPenalty = game.pendingDraw > 0;

    tx.set(handRef(code, uid), { cards: newHand } satisfies HandDoc);
    tx.update(roomRef(code), {
      players,
      drawPile: res.drawPile,
      discardPile: res.discardPile,
      pendingDraw: 0,
      currentTurn: nextUid,
      lastAction: drewPenalty
        ? `${players[uid].name} picked ${res.taken.length}`
        : `${players[uid].name} went to market`,
    });
  });
}

/** Marks that a player has announced their last card. */
export async function sayLastCard(code: string, uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) return;
    const game = snap.data() as GameState;
    const name = game.players[uid]?.name ?? 'Player';
    tx.update(roomRef(code), {
      [`players.${uid}.saidLastCard`]: true,
      lastAction: `${name}: Last card!`,
    });
  });
}

/** Host-only: resets the room to waiting for a new round (scores are kept). */
export async function resetRoom(code: string, uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(roomRef(code));
    if (!snap.exists()) throw new Error('Room not found.');
    const game = snap.data() as GameState;
    if (game.hostUid !== uid) throw new Error('Only the host can restart.');

    const players = { ...game.players };
    // Reset each known player's hand via a write (no read needed, so the
    // private-hand read rule is never violated).
    for (const u of game.turnOrder) {
      players[u] = { ...players[u], handCount: 0, saidLastCard: false };
      tx.set(handRef(code, u), { cards: [] } satisfies HandDoc);
    }

    tx.update(roomRef(code), {
      status: 'waiting',
      players,
      drawPile: [],
      discardPile: [],
      calledShape: null,
      pendingDraw: 0,
      currentTurn: game.turnOrder[0],
      winner: null,
      lastAction: 'New round. Host can start when ready.',
    });
  });
}

const SHAPE_LABEL: Record<Shape, string> = {
  circle: 'Circle',
  triangle: 'Triangle',
  cross: 'Cross',
  square: 'Square',
  star: 'Star',
  whot: 'Whot',
};

function describe(card: Card): string {
  return card.shape === 'whot' ? 'Whot' : `${SHAPE_LABEL[card.shape]} ${card.number}`;
}
