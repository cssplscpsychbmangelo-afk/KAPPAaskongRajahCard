import { cardThemes } from '../data.js';
import { CardMotif } from './Illustrations.jsx';

export default function CardPaper({ card, compact = false, opened = false, className = '' }) {
  const theme = cardThemes[card.color] || cardThemes.ivory;
  const template = ['classic', 'midnight', 'berry'].includes(card.template) ? card.template : 'classic';
  const font = ['serif', 'sans', 'handwritten'].includes(card.font) ? card.font : 'serif';
  const decoration = ['tree', 'star', 'snowflake', 'gift'].includes(card.decoration) ? card.decoration : 'tree';

  return (
    <article
      className={`card-paper template-${template} font-${font} ${compact ? 'card-compact' : ''} ${opened ? 'card-opened' : ''} ${className}`}
      data-template={template}
      data-color={card.color}
      data-decoration={decoration}
      data-font={font}
      style={{
        '--card-bg': theme.background,
        '--card-ink': theme.ink,
        '--card-accent': theme.accent,
        '--card-soft': theme.soft,
      }}
    >
      <div className="postcard-inner">
        <div className="postcard-topline">
          <span>DEAR CHRISTMAS</span>
          <span className="postcard-star">✦</span>
        </div>
        <CardMotif decoration={decoration} />
        <p className="card-overline">A LITTLE NOTE FOR YOU</p>
        <h3>Dear {card.recipient || 'someone special'},</h3>
        <p className="card-message">
          {card.message || 'Wishing you a Christmas filled with love, laughter, and a little bit of magic.'}
        </p>
        <div className="card-signature">
          <span>With Christmas love,</span>
          <strong>{card.sender || 'someone kind'}</strong>
        </div>
        <div className="postcard-bottomline">
          <span>25 · 12</span>
          <span>made with love</span>
        </div>
      </div>
    </article>
  );
}
