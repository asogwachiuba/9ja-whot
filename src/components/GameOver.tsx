import { GameState } from '../game/types';
import Scoreboard from './Scoreboard';

interface GameOverProps {
  game: GameState;
  uid: string;
  onRestart: () => void;
  onLeave: () => void;
}

export default function GameOver({ game, uid, onRestart, onLeave }: GameOverProps) {
  const winner = game.winner ? game.players[game.winner] : null;
  const youWon = game.winner === uid;
  const isHost = game.hostUid === uid;

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal modal--center">
        <h2>{youWon ? 'You win!' : `${winner?.name ?? 'Someone'} wins!`}</h2>
        <p className="muted">Thanks for playing Naija Whot.</p>
        <Scoreboard game={game} uid={uid} />
        <div className="modal__actions">
          {isHost ? (
            <button type="button" className="btn" onClick={onRestart}>
              Play again
            </button>
          ) : (
            <p className="muted">Waiting for the host to start a new round.</p>
          )}
          <button type="button" className="btn btn--ghost" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
}
