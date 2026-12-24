import { useEffect, useMemo, useRef, useState } from 'react';
import { CARD_BY_ID } from '../game/cards';
import { formatNumber, rollCard } from '../game/engine';
import type { RollResult } from '../game/store';
import type { CardInstance } from '../game/types';
import { PANES, THUMBS } from './art';
import { Pips } from './CardView';
import { Dialog } from './Dialog';

const REEL_LENGTH = 34;
const REEL_STOP = 29;

interface Props {
  result: RollResult;
  again: { label: string; blocked: string | null; onRoll: () => void };
  onClose: () => void;
}

export function RollStage({ result, again, onClose }: Props) {
  const reel = result.tier === 'high' && result.cards.length === 1;
  const [spinning, setSpinning] = useState(reel);
  const best = result.cards.some(c => c.rarity === 'legendary' || c.rarity === 'mythical');
  return (
    <Dialog title={spinning ? 'The Window turns' : reel ? CARD_BY_ID[result.cards[0].id].name : 'Your new cards'} className={`roll ${best && !spinning ? 'jackpot' : ''}`} onClose={onClose}>
      {spinning
        ? <Reel winner={result.cards[0]} onDone={() => setSpinning(false)} />
        : (
          <div className={`reveal n${result.cards.length}`}>
            {result.cards.map((card, i) => (
              <div key={card.instanceId} className={`flip r-${card.rarity} f-${card.foilType}`} style={{ animationDelay: `${i * 70}ms` }}>
                <img src={(result.cards.length === 1 ? PANES : THUMBS)[card.id]} alt="" />
                <span className="foil" />
                {result.fresh.has(card.id) && <span className="fresh">New pane</span>}
                <span className="caption">
                  <span className="name">{card.name}</span>
                  <span className="output">{card.isOneTimeUse ? 'One use' : `${formatNumber(card.cps)}/s`}</span>
                </span>
                <Pips rarity={card.rarity} />
              </div>
            ))}
          </div>
        )}
      <footer>
        {spinning
          ? <button type="button" onClick={() => setSpinning(false)}>Skip</button>
          : <>
            <button type="button" onClick={again.onRoll} disabled={!!again.blocked}>{again.label}</button>
            <button type="button" className="primary" onClick={onClose}>Done</button>
            {again.blocked && <span className="why">{again.blocked}</span>}
          </>}
      </footer>
    </Dialog>
  );
}

function Reel({ winner, onDone }: { winner: CardInstance; onDone: () => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const items = useMemo(() => Array.from({ length: REEL_LENGTH }, (_, i) => (i === REEL_STOP ? winner : rollCard('high', 0))), [winner]);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const el = strip.current!;
    const stop = el.children[REEL_STOP] as HTMLElement;
    const x = stop.offsetLeft + stop.offsetWidth / 2 - el.parentElement!.clientWidth / 2;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spin = el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-x}px)` }],
      { duration: still ? 1 : 4200, easing: 'cubic-bezier(.12,.7,.12,1)', fill: 'forwards' });
    let timer = 0;
    spin.onfinish = () => { timer = window.setTimeout(() => done.current(), 450); };
    return () => { spin.cancel(); clearTimeout(timer); };
  }, [items]);
  return (
    <div className="reel" aria-hidden="true">
      <div className="strip" ref={strip}>
        {items.map((card, i) => <div key={i} className={`r-${card.rarity}`}><img src={THUMBS[card.id]} alt="" /></div>)}
      </div>
    </div>
  );
}
