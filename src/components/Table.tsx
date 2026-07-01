import { useState } from 'react';
import { useGame } from '../hooks/useGame';
import { useHand } from '../hooks/useHand';
import { Card, Shape } from '../game/types';
import { topCard } from '../game/rules';
import { drawCard, MIN_PLAYERS, playCard, resetRoom, sayLastCard, startGame } from '../services/rooms';
import CardView, { SHAPE_GLYPH } from './CardView';
import Hand from './Hand';
import PlayerSeat from './PlayerSeat';
import ShapePicker from './ShapePicker';
import GameOver from './GameOver';
import Scoreboard from './Scoreboard';

interface TableProps {
  code: string;
  uid: string;
  onLeave: () => void;
}

export default function Table({ code, uid, onLeave }: TableProps) {
  const { game, error: subError } = useGame(code);
  const hand = useHand(code, uid);
  const [pendingWhot, setPendingWhot] = useState<Card | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  if (subError) return <div className="panel error">{subError}</div>;
  if (!game) return <div className="panel">Loading room…</div>;

  const isYourTurn = game.currentTurn === uid && game.status === 'playing';
  const isHost = game.hostUid === uid;
  const players = game.turnOrder.map((u) => game.players[u]).filter(Boolean);

  async function run(fn: () => Promise<void>) {
    setActionError(null);
    try {
      await fn();
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  function handlePlay(card: Card) {
    if (card.shape === 'whot') {
      setPendingWhot(card);
      return;
    }
    run(() => playCard(code, uid, card));
  }

  function handleCallShape(shape: Shape) {
    const card = pendingWhot;
    setPendingWhot(null);
    if (card) run(() => playCard(code, uid, card, shape));
  }

  function copyCode() {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  const leaveModal = confirmLeave ? (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal modal--center">
        <h3>Leave game?</h3>
        <p className="muted">You'll return to the lobby. You can rejoin later with the room code.</p>
        <div className="modal__actions">
          <button className="btn btn--warn" onClick={onLeave}>Leave</button>
          <button className="btn btn--ghost" onClick={() => setConfirmLeave(false)}>Stay</button>
        </div>
      </div>
    </div>
  ) : null;

  // --- Waiting room ---
  if (game.status === 'waiting') {
    return (
      <div className="room">
        <div className="room__topbar">
          <button className="btn btn--ghost" onClick={() => setConfirmLeave(true)}>← Leave</button>
          <div className="roomcode" onClick={copyCode} title="Click to copy">
            Room <strong>{code}</strong> {copied ? '(copied!)' : '⧉'}
          </div>
        </div>
        <div className="panel">
          <h2>Waiting room</h2>
          <p className="muted">Share the room code so friends can join.</p>
          <ul className="player-list">
            {players.map((p) => (
              <li key={p.uid}>
                {p.name}
                {p.uid === game.hostUid && <span className="tag tag--host">host</span>}
                {p.uid === uid && <span className="tag">you</span>}
              </li>
            ))}
          </ul>
          {isHost ? (
            <button
              className="btn btn--primary"
              disabled={players.length < MIN_PLAYERS}
              onClick={() => run(() => startGame(code, uid))}
            >
              {players.length < MIN_PLAYERS
                ? `Need ${MIN_PLAYERS}+ players`
                : `Start game (${players.length})`}
            </button>
          ) : (
            <p className="muted">Waiting for the host to start…</p>
          )}
          {actionError && <p className="error">{actionError}</p>}
        </div>
        <div className="panel">
          <Scoreboard game={game} uid={uid} />
        </div>
        {leaveModal}
      </div>
    );
  }

  // --- Playing / finished ---
  const top = topCard(game);
  const youHaveOneLeft = hand.length === 1;
  const me = game.players[uid];

  return (
    <div className="room">
      <div className="room__topbar">
        <button className="btn btn--ghost" onClick={() => setConfirmLeave(true)}>← Leave</button>
        <div className="roomcode" onClick={copyCode} title="Click to copy">
          Room <strong>{code}</strong> {copied ? '(copied!)' : '⧉'}
        </div>
      </div>

      <div className="seats">
        {players.map((p) => (
          <PlayerSeat
            key={p.uid}
            player={p}
            isCurrentTurn={game.currentTurn === p.uid}
            isHost={p.uid === game.hostUid}
            isYou={p.uid === uid}
          />
        ))}
      </div>

      <div className="board">
        <div className="board__pile">
          <span className="muted">Market</span>
          <CardView faceDown />
          <span className="pile-count">{game.drawPile.length} left</span>
        </div>

        <div className="board__pile">
          <span className="muted">Top card</span>
          <CardView card={top} />
          {game.calledShape && (
            <span className="called">
              called {SHAPE_GLYPH[game.calledShape]} {game.calledShape}
            </span>
          )}
          {game.pendingDraw > 0 && <span className="pending">pick {game.pendingDraw}!</span>}
        </div>
      </div>

      <p className="log">{game.lastAction}</p>

      <div className="controls">
        <button
          className="btn"
          disabled={!isYourTurn}
          onClick={() => run(() => drawCard(code, uid))}
        >
          {game.pendingDraw > 0 ? `Pick ${game.pendingDraw}` : 'Go to market'}
        </button>
        {youHaveOneLeft && !me?.saidLastCard && (
          <button className="btn btn--warn" onClick={() => run(() => sayLastCard(code, uid))}>
            Say "Last card!"
          </button>
        )}
      </div>

      <div className="myhand">
        <div className="myhand__label">
          {isYourTurn ? <strong className="turn-flag">Your turn</strong> : <span className="muted">Waiting…</span>}
          <span className="muted"> {hand.length} cards</span>
        </div>
        <Hand hand={hand} game={game} isYourTurn={isYourTurn} onPlay={handlePlay} />
      </div>

      {actionError && <p className="error">{actionError}</p>}

      {pendingWhot && (
        <ShapePicker onPick={handleCallShape} onCancel={() => setPendingWhot(null)} />
      )}

      {leaveModal}

      {game.status === 'finished' && (
        <GameOver
          game={game}
          uid={uid}
          onRestart={() => run(() => resetRoom(code, uid))}
          onLeave={onLeave}
        />
      )}
    </div>
  );
}
