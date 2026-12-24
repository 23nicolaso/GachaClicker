import { useState } from 'react';
import { CARD_BY_ID, MAX_BOOSTS, SET_BONUSES } from '../game/cards';
import { cardPower, enhancementsNeeded, formatNumber, interactionOf, namedBond, neighboursOf, realmOf } from '../game/engine';
import { recycleReward, type Game } from '../game/store';
import type { Buff, CardInstance } from '../game/types';
import { PANES, THUMBS } from './art';
import { Pips } from './CardView';
import { Dialog } from './Dialog';
import { LeftIcon, LockIcon, RightIcon } from './icons';

const BUFF_TEXT: Record<Buff['type'], (v: number) => string> = {
  cps: v => `All CPS x${+(1 + v).toFixed(2)}`,
  onClick: v => `Click power +${Math.round(v * 100)}%`,
  critRate: v => `Crit chance +${Math.round(v * 100)}%`,
  critMultiplier: v => `Crit damage x${+(1 + v).toFixed(2)}`,
  luck: v => `Luck +${v}`,
  sacrificeMultiplier: v => `Merging and feeding count +${v}`,
};
const FOIL_NAMES = { normal: '', holo: 'Holo', 'reverse-holo': 'Reverse holo', 'full-art': 'Full art', phantom: 'Phantom' };

interface Props {
  game: Game;
  /** A card in play, or just an id when opened from the Window. */
  card?: CardInstance;
  cardId: string;
  onClose: () => void;
  onTarget: (card: CardInstance) => void;
  onOpen: (cardId: string) => void;
}

export function CardSheet({ game, card, cardId, onClose, onTarget, onOpen }: Props) {
  const info = card ?? CARD_BY_ID[cardId];
  const { state, stats } = game;
  const slot = card ? game.deckIndex(card.instanceId) : -1;
  const out = slot >= 0 ? stats.cards[slot] : null;
  const set = SET_BONUSES.find(s => s.name === info.set);
  const near = neighboursOf(info.id);
  const [confirming, setConfirming] = useState(false);

  return (
    <Dialog title={info.name} className={`sheet r-${info.rarity}`} onClose={onClose}>
      <div className="sheet-grid">
        <figure className={`pane f-${card?.foilType ?? 'normal'}`}>
          <img src={PANES[info.id]} alt={`Stained-glass painting of ${info.name}`} />
          <span className="foil" />
        </figure>
        <div className="sheet-text">
          <p className="kind">
            <Pips rarity={info.rarity} /> <span className="rarity">{info.rarity}</span>
            <span>{realmOf(info.id)}</span>
            {card && card.foilType !== 'normal' && <span className="foil-name">{FOIL_NAMES[card.foilType]} foil</span>}
          </p>
          <p className="flavour">{info.description}</p>
          {info.ability && <p className="ability">{info.ability}</p>}
          {info.buffs && !info.isOneTimeUse && (
            <p className="ability">While in your deck: {info.buffs.map(b => BUFF_TEXT[b.type](b.value)).join('. ')}.</p>
          )}

          {card && !card.isOneTimeUse && (
            <dl className="stats">
              <div><dt>Makes</dt><dd>{formatNumber(out ? out.cps : card.currentCps * cardPower(card))}/s</dd></div>
              <div><dt>Per click</dt><dd>{formatNumber(out ? out.click : card.onClick * cardPower(card))}</dd></div>
              <div><dt>Crit</dt><dd>{Math.round((out?.critRate ?? card.critRate) * 100)}% for x{formatNumber(+(out?.critMultiplier ?? card.critMultiplier).toFixed(1))}</dd></div>
              <div><dt>Level {card.level}</dt><dd>{Math.floor(card.enhancements)}/{enhancementsNeeded(card.level)} merges</dd></div>
              {card.boosts > 0 && <div><dt>Boosters</dt><dd>{card.boosts}/{MAX_BOOSTS}</dd></div>}
            </dl>
          )}
          {out?.silenced && <p className="note">Old God has silenced this card's own buffs.</p>}
          {card?.isOneTimeUse && <p className="note">{card.uses} use{card.uses === 1 ? '' : 's'} left.</p>}

          {card && (
            <div className="actions">
              {card.isOneTimeUse
                ? <button type="button" className="primary" disabled={card.isLocked} onClick={() => onTarget(card)}>Use on a card</button>
                : slot >= 0
                  ? <>
                    <button type="button" className="square" disabled={slot === 0} onClick={() => game.place(card.instanceId, slot - 1)} aria-label="Move left in deck"><LeftIcon /></button>
                    <button type="button" className="square" disabled={slot >= state.activeSlots - 1} onClick={() => game.place(card.instanceId, slot + 1)} aria-label="Move right in deck"><RightIcon /></button>
                    <button type="button" onClick={() => { game.unequip(card.instanceId); onClose(); }}>Take out of deck</button>
                  </>
                  : <button type="button" className="primary" onClick={() => {
                    const free = game.firstFreeSlot();
                    if (free >= 0) { game.place(card.instanceId, free); onClose(); } else onTarget(card);
                  }}>{game.firstFreeSlot() >= 0 ? 'Place in deck' : 'Swap into deck'}</button>}
              <MergeButton game={game} card={card} />
              {!card.isOneTimeUse && !card.isLocked && canFeed(game, card) && (
                <button type="button" onClick={() => onTarget(card)}>Feed to a card</button>
              )}
              <button type="button" onClick={() => game.toggleLock(card.instanceId)} aria-pressed={card.isLocked}><LockIcon /> {card.isLocked ? 'Unlock' : 'Lock'}</button>
              <button type="button" className={confirming ? 'danger' : ''} disabled={card.isLocked} onClick={() => {
                if (!confirming) return setConfirming(true);
                game.recycle(card.instanceId);
                onClose();
              }}>{confirming ? `Yes, recycle for ${recycleReward(card)} mystical` : 'Recycle'}</button>
            </div>
          )}
        </div>
      </div>

      <section className="touching">
        <h3>Touches in the Window</h3>
        <p>Place any of these next to {info.name} in your deck and both make more.</p>
        <ul>
          {near.map(id => {
            const known = state.discovered.includes(id);
            const bond = namedBond(info.id, id);
            return (
              <li key={id}>
                <button type="button" className={known ? '' : 'unknown'} disabled={!known} onClick={() => onOpen(id)}>
                  <img src={THUMBS[id]} alt="" loading="lazy" />
                  <span><b>{known ? CARD_BY_ID[id].name : 'Not found yet'}</b>{bond ? `${bond.name}: ${bond.text}` : 'Bond: both x1.5'}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {set && <p className="set-line"><b>{set.name} set.</b> {set.required} in your deck: {set.text}.</p>}
      </section>
    </Dialog>
  );
}

function canFeed(game: Game, card: CardInstance) {
  return [...game.state.inventory, ...game.state.deck].some(c => c && interactionOf(card, c) === 'feed');
}

function MergeButton({ game, card }: { game: Game; card: CardInstance }) {
  const copies = [...game.state.inventory, ...game.state.deck].filter(c => c && c.id === card.id && c !== card && !c.isLocked);
  if (!copies.length) return null;
  return (
    <button type="button" onClick={() => copies.forEach(c => game.useOn(c!.instanceId, card.instanceId))}>
      Merge {copies.length} cop{copies.length === 1 ? 'y' : 'ies'}
    </button>
  );
}

