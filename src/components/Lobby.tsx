import { FormEvent, useState } from 'react';
import { createRoom, joinRoom } from '../services/rooms';

interface LobbyProps {
  uid: string;
  initialName: string;
  onEnter: (code: string, name: string) => void;
}

export default function Lobby({ uid, initialName, onEnter }: LobbyProps) {
  const [name, setName] = useState(initialName);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanName = () => name.trim() || 'Player';

  async function handleCreate() {
    setBusy(true);
    setError(null);
    try {
      const newCode = await createRoom(uid, cleanName());
      onEnter(newCode, cleanName());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      await joinRoom(trimmed, uid, cleanName());
      onEnter(trimmed, cleanName());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lobby">
      <header className="lobby__header">
        <h1>Naija Whot</h1>
        <p className="muted">Play the classic Nigerian card game with friends online.</p>
      </header>

      <label className="field">
        <span>Your name</span>
        <input
          value={name}
          maxLength={16}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter a name"
        />
      </label>

      <button type="button" className="btn btn--primary" onClick={handleCreate} disabled={busy}>
        Create a room
      </button>

      <div className="divider"><span>or</span></div>

      <form className="join" onSubmit={handleJoin}>
        <label className="field">
          <span>Join with a code</span>
          <input
            value={code}
            maxLength={4}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. K7QP"
            className="code-input"
          />
        </label>
        <button type="submit" className="btn" disabled={busy || !code.trim()}>
          Join room
        </button>
      </form>

      {error && <p className="error">{error}</p>}
    </div>
  );
}
