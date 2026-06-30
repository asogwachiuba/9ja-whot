import { Card, GameState } from '../game/types';
import { canPlay } from '../game/rules';
import CardView from './CardView';

interface HandProps {
  hand: Card[];
  game: GameState;
  isYourTurn: boolean;
  onPlay: (card: Card) => void;
}

export default function Hand({ hand, game, isYourTurn, onPlay }: HandProps) {
  if (hand.length === 0) {
    return <p className="muted">No cards.</p>;
  }
  return (
    <div className="hand">
      {hand.map((card) => {
        const playable = isYourTurn && canPlay(card, game);
        return (
          <CardView key={card.id} card={card} playable={playable} onClick={() => onPlay(card)} />
        );
      })}
    </div>
  );
}
