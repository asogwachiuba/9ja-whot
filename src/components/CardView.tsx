import { Card, Shape } from '../game/types';

export const SHAPE_GLYPH: Record<Shape, string> = {
  circle: '\u25CF', // ●
  triangle: '\u25B2', // ▲
  cross: '\u271A', // ✚
  square: '\u25A0', // ■
  star: '\u2605', // ★
  whot: '?',
};

interface CardViewProps {
  card?: Card;
  faceDown?: boolean;
  playable?: boolean;
  small?: boolean;
  onClick?: () => void;
}

export default function CardView({ card, faceDown, playable, small, onClick }: CardViewProps) {
  const classes = ['card'];
  if (small) classes.push('card--small');
  if (faceDown) classes.push('card--back');
  if (playable) classes.push('card--playable');
  if (onClick && playable) classes.push('card--clickable');

  if (faceDown || !card) {
    return <div className={classes.join(' ')} aria-label="face-down card" />;
  }

  const isWhot = card.shape === 'whot';
  return (
    <button
      type="button"
      className={classes.join(' ')}
      data-shape={card.shape}
      onClick={playable ? onClick : undefined}
      disabled={!playable}
      aria-label={isWhot ? 'Whot' : `${card.shape} ${card.number}`}
    >
      <span className="card__corner card__corner--tl">{isWhot ? '20' : card.number}</span>
      <span className="card__glyph">{SHAPE_GLYPH[card.shape]}</span>
      {isWhot ? (
        <span className="card__whot">WHOT</span>
      ) : (
        <span className="card__corner card__corner--br">{card.number}</span>
      )}
    </button>
  );
}
