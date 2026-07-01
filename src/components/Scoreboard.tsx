import { GameState } from '../game/types';

interface ScoreboardProps {
  game: GameState;
  uid: string;
}

/** Shows rounds won per player, highest first. */
export default function Scoreboard({ game, uid }: ScoreboardProps) {
  const rows = game.turnOrder
    .map((u) => ({ player: game.players[u], score: game.scores?.[u] ?? 0 }))
    .filter((r) => r.player)
    .sort((a, b) => b.score - a.score);

  return (
    <div className="scoreboard">
      <h3 className="scoreboard__title">Scoreboard</h3>
      <ul className="scoreboard__list">
        {rows.map(({ player, score }) => (
          <li key={player.uid} className={player.uid === uid ? 'is-you' : ''}>
            <span className="scoreboard__name">
              {player.name}
              {player.uid === uid && <span className="tag">you</span>}
            </span>
            <span className="scoreboard__score">{score}</span>
          </li>
        ))}
      </ul>
      <p className="muted">Rounds won</p>
    </div>
  );
}
