import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { GameState } from '../game/types';

/** Subscribes to a room document and returns the live shared game state. */
export function useGame(roomCode: string | null) {
  const [game, setGame] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomCode) {
      setGame(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'rooms', roomCode),
      (snap) => {
        setGame(snap.exists() ? (snap.data() as GameState) : null);
        setError(null);
      },
      (err) => setError(err.message)
    );
    return unsub;
  }, [roomCode]);

  return { game, error };
}
