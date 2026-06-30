import { CALLABLE_SHAPES, Shape } from '../game/types';
import { SHAPE_GLYPH } from './CardView';

interface ShapePickerProps {
  onPick: (shape: Shape) => void;
  onCancel: () => void;
}

const LABELS: Record<string, string> = {
  circle: 'Circle',
  triangle: 'Triangle',
  cross: 'Cross',
  square: 'Square',
  star: 'Star',
};

export default function ShapePicker({ onPick, onCancel }: ShapePickerProps) {
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal">
        <h3>Call a shape</h3>
        <p className="muted">The next player must follow with this shape.</p>
        <div className="shape-grid">
          {CALLABLE_SHAPES.map((shape) => (
            <button
              key={shape}
              type="button"
              className="shape-choice"
              data-shape={shape}
              onClick={() => onPick(shape)}
            >
              <span className="shape-choice__glyph">{SHAPE_GLYPH[shape]}</span>
              <span>{LABELS[shape]}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
