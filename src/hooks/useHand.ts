import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Card } from '../game/types';

/** Subscribes to the current player's private hand subcollection document. */
export function useHand(roomCode: string | null, uid: string | null) {
  const [hand, setHand] = useState<Card[]>([]);

  useEffect(() => {
    if (!roomCode || !uid) {
      setHand([]);
      return;
    }
    const unsub = onSnapshot(doc(db, 'rooms', roomCode, 'hands', uid), (snap) => {
      const data = snap.data() as { cards?: Card[] } | undefined;
      setHand(data?.cards ?? []);
    });
    return unsub;
  }, [roomCode, uid]);

  return hand;
}
