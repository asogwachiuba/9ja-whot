import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInAnonymously, User } from 'firebase/auth';
import { auth } from '../firebase';

/** Signs the visitor in anonymously and exposes the resulting Firebase user. */
export function useAuth() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(!auth.currentUser);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      if (u) {
        setUser(u);
        setLoading(false);
      } else {
        signInAnonymously(auth).catch((err) => {
          console.error('Anonymous sign-in failed', err);
          setLoading(false);
        });
      }
    });
    return unsub;
  }, []);

  return { user, loading };
}
