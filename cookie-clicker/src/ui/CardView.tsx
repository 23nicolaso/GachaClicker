import { memo } from 'react';
import { RARITIES } from '../game/cards';
import { formatNumber } from '../game/engine';
import type { CardInstance } from '../game/types';
import { THUMBS } from './art';
import { LockIcon, ShieldIcon } from './icons';

interface Props {
  card: CardInstance;
  /** Output to print; the caller decides whether that includes deck buffs. */
  cps: number;
  state?: 'selected' | 'target' | 'dim' | '';
  bondable?: boolean;
  silenced?: boolean;
  onClick: (card: CardInstance) => void;
  onDragStart: (card: CardInstance) => void;
  onDragEnd: () => void;
}

export const CardView = memo(function CardView({ card, cps, state = '', bondable, silenced, onClick, onDragStart, onDragEnd }: Props) {
  return (
    <button
      type="button"
      className={`card r-${card.rarity} f-${card.foilType} ${state}`}
      draggable={!card.isLocked}
      onDragStart={e => { e.dataTransfer.setData('text/plain', card.instanceId); e.dataTransfer.effectAllowed = 'move'; onDragStart(card); }}
      onDragEnd={onDragEnd}
      onClick={() => onClick(card)}
      aria-label={`${card.name}, ${card.rarity}${card.isOneTimeUse ? `, ${card.uses} uses` : `, level ${card.level}`}`}
    >
      <img src={THUMBS[card.id]} alt="" draggable={false} />
      <span className="foil" />
      <span className="marks">
        {card.level > 1 && <b>{card.level}</b>}
        {card.isOneTimeUse && <b>x{card.uses}</b>}
        {card.isLocked && <LockIcon />}
        {card.resetProtected && <ShieldIcon />}
      </span>
      {bondable && <span className="bondable" title="Would bond with a card in your deck" />}
      <span className="caption">
        <span className="name">{card.name}</span>
        <span className="output">{silenced ? 'Silenced, ' : ''}{card.isOneTimeUse ? 'Use on a card' : `${formatNumber(cps)}/s`}</span>
      </span>
      <Pips rarity={card.rarity} />
    </button>
  );
});

/** Rarity as a count, so it does not rely on colour alone. */
export function Pips({ rarity }: { rarity: CardInstance['rarity'] }) {
  return <span className="pips">{RARITIES.slice(0, RARITIES.indexOf(rarity) + 1).map(r => <i key={r} />)}</span>;
}
