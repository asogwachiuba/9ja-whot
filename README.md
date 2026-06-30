# Naija Whot — Multiplayer

A real-time, online multiplayer version of the classic Nigerian card game **Whot**, built with React + Vite + TypeScript and Firebase (Anonymous Auth + Firestore). Players join rooms with a short code and play on any device.

## Gameplay (standard Naija rules)

- 54-card deck: Circle, Triangle, Cross, Square, Star, plus 5 Whot wildcards (no 6 or 9).
- Match the top card by **shape or number**, or play a **Whot (20)** and call a shape.
- Command cards:
  - **1 — Hold On:** play again.
  - **2 — Pick Two:** next player draws 2 (can be stacked to pass it on / accumulate).
  - **8 — Suspension:** skip the next player.
  - **14 — General Market:** every other player draws 1.
  - **20 — Whot:** wild; the player calls the shape that must follow.
- First player to empty their hand wins. Empty market reshuffles the discard pile.

## Tech

- **Frontend:** React 18 + Vite + TypeScript
- **Realtime/Backend:** Firebase Firestore (`onSnapshot`) + Anonymous Auth
- **Hosting:** Firebase Hosting

## Project structure

```
src/
  firebase.ts          Firebase init (reads VITE_FIREBASE_* env vars)
  game/                Pure game logic (deck, rules, types) + unit tests
  services/rooms.ts    Firestore transactions: create/join/start/play/draw
  hooks/               useAuth, useGame (room), useHand (private hand)
  components/           Lobby, Table, Hand, PlayerSeat, ShapePicker, GameOver, CardView
```

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and fill in your Firebase web config
   (already populated for the `ja-whot` project).

3. In the [Firebase console](https://console.firebase.google.com):
   - Enable **Authentication → Anonymous**.
   - Create a **Firestore database**.

4. Run the dev server:

```bash
npm run dev
```

Open two browser windows (or use an incognito window) to simulate multiple players.

## Tests

Pure game-logic unit tests (deck + rules):

```bash
npm test
```

## Deploy

```bash
npm run build
npx firebase deploy            # deploys Firestore rules + Hosting
```

The included `firestore.rules` restricts each player's hand so only its owner
can read it, while keeping the shared room readable by everyone in the game.

## Notes & limitations

- **Client-authoritative:** game logic runs in the browser. The private-hand
  subcollection prevents opponents from reading your cards, but a determined
  user could still craft invalid writes. Moving the rules engine into Cloud
  Functions would make it fully cheat-proof (future work).
- House rules vary; all special-card effects live in
  [`src/game/rules.ts`](src/game/rules.ts) and are easy to change.
