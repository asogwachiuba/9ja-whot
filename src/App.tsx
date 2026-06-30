import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import Lobby from './components/Lobby';
import Table from './components/Table';

const NAME_KEY = 'whot:name';
const ROOM_KEY = 'whot:room';

function readInitialRoom(): string | null {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toUpperCase();
  if (hash) return hash;
  return localStorage.getItem(ROOM_KEY);
}

export default function App() {
  const { user, loading } = useAuth();
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [roomCode, setRoomCode] = useState<string | null>(() => readInitialRoom());

  useEffect(() => {
    if (roomCode) {
      localStorage.setItem(ROOM_KEY, roomCode);
      window.location.hash = `/${roomCode}`;
    } else {
      localStorage.removeItem(ROOM_KEY);
      window.location.hash = '';
    }
  }, [roomCode]);

  function enter(code: string, playerName: string) {
    localStorage.setItem(NAME_KEY, playerName);
    setName(playerName);
    setRoomCode(code);
  }

  if (loading || !user) {
    return (
      <div className="app app--center">
        <p className="muted">Connecting…</p>
      </div>
    );
  }

  return (
    <div className="app">
      {roomCode ? (
        <Table code={roomCode} uid={user.uid} onLeave={() => setRoomCode(null)} />
      ) : (
        <Lobby uid={user.uid} initialName={name} onEnter={enter} />
      )}
    </div>
  );
}
