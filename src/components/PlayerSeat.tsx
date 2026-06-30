import { PlayerInfo } from '../game/types';

interface PlayerSeatProps {
  player: PlayerInfo;
  isCurrentTurn: boolean;
  isHost: boolean;
  isYou: boolean;
}

export default function PlayerSeat({ player, isCurrentTurn, isHost, isYou }: PlayerSeatProps) {
  return (
    <div className={`seat ${isCurrentTurn ? 'seat--active' : ''}`}>
      <div className="seat__name">
        {player.name}
        {isYou && <span className="tag">you</span>}
        {isHost && <span className="tag tag--host">host</span>}
        {!player.connected && <span className="tag tag--away">away</span>}
      </div>
      <div className="seat__cards">
        <span className="seat__count">{player.handCount}</span>
        <span className="muted">cards</span>
        {player.handCount === 1 && player.saidLastCard && (
          <span className="tag tag--last">last card!</span>
        )}
      </div>
    </div>
  );
}
