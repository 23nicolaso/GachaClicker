import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type DragEvent } from 'react';
import mysticUrl from './art/mystic.webp';
import { DECK_SIZE, HIGH_ROLL_COST, MAX_INVENTORY, PACK_SIZE, PRESTIGE_MIN } from './game/cards';
import { cardPower, formatNumber, interactionOf, touches, type Interaction } from './game/engine';
import { Game, prestigeReward, recycleReward, slotCost, type Notice, type RollResult } from './game/store';
import type { CardInstance } from './game/types';
import { Achievements } from './ui/Achievements';
import { THUMBS } from './ui/art';
import { CardSheet } from './ui/CardSheet';
import { CardView } from './ui/CardView';
import { CookiePanel } from './ui/CookiePanel';
import { Dialog } from './ui/Dialog';
import { Effects } from './ui/Effects';
import { GreatWindow } from './ui/GreatWindow';
import { LinkIcon, LockIcon, MenuIcon, RecycleIcon, TrophyIcon, WindowIcon } from './ui/icons';
import { RollStage } from './ui/RollStage';

type Open = { view: 'window' | 'achievements' | 'menu' | 'prestige' | 'reset' } | { view: 'card'; cardId: string; instanceId?: string; back?: 'window' };

const VERBS: Record<Interaction, string> = {
  merge: 'merge', feed: 'feed', foil: 'repaint', protect: 'protect', boost: 'boost', insight: 'sharpen', might: 'empower', fuse: 'fuse',
};

function openStorage() {
  try { return window.localStorage; } catch { return null; }
}

export default function App() {
  const game = useMemo(() => new Game(openStorage()), []);
  const state = useSyncExternalStore(game.subscribe, game.getState);
  const { stats } = game;

  const [open, setOpen] = useState<Open | null>(null);
  const [roll, setRoll] = useState<RollResult | null>(null);
  const [notice, setNotice] = useState<(Notice & { key: number }) | null>(null);
  /** The card being dragged, or picked with "Use on a card". */
  const [held, setHeld] = useState<{ id: string; how: 'drag' | 'tap' } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const heldCard = held ? game.find(held.id) : undefined;

  useEffect(() => {
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      game.tick((now - last) / 1000);
      last = now;
    }, 100);
    const save = () => game.save();
    addEventListener('pagehide', save);
    (window as unknown as { addCookies: (n: number) => void }).addCookies = n => game.addCookies(n);
    return () => { clearInterval(timer); removeEventListener('pagehide', save); };
  }, [game]);

  useEffect(() => game.onNotice(n => setNotice({ ...n, key: Date.now() })), [game]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (held?.how !== 'tap') return;
    const cancel = (e: KeyboardEvent) => e.key === 'Escape' && setHeld(null);
    addEventListener('keydown', cancel);
    return () => removeEventListener('keydown', cancel);
  }, [held]);

  // ------------------------------------------------------------- dropping

  const dropOnCard = useCallback((sourceId: string, target: CardInstance) => {
    if (game.useOn(sourceId, target.instanceId)) return;
    const slot = game.deckIndex(target.instanceId);
    if (slot >= 0) game.place(sourceId, slot);
    else if (game.deckIndex(sourceId) >= 0) game.unequip(sourceId);
    else game.reorder(sourceId, target.instanceId);
  }, [game]);

  const zone = (key: string, onDrop: (sourceId: string) => void) => ({
    onDragOver: (e: DragEvent) => { e.preventDefault(); if (over !== key) setOver(key); },
    onDragLeave: () => setOver(null),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(null);
      setHeld(null);
      const id = e.dataTransfer.getData('text/plain');
      if (game.find(id)) onDrop(id);
    },
  });

  const heldRef = useRef(held);
  heldRef.current = held;
  const onCardClick = useCallback((card: CardInstance) => {
    const source = heldRef.current?.how === 'tap' ? game.find(heldRef.current.id) : undefined;
    if (!source) return setOpen({ view: 'card', cardId: card.id, instanceId: card.instanceId });
    if (source === card) return setHeld(null);
    if (interactionOf(source, card)) {
      game.useOn(source.instanceId, card.instanceId);
      if (!game.find(source.instanceId)) setHeld(null);
    } else if (!source.isOneTimeUse && game.deckIndex(card.instanceId) >= 0) {
      game.place(source.instanceId, game.deckIndex(card.instanceId));
      setHeld(null);
    }
  }, [game]);
  const onDragStart = useCallback((card: CardInstance) => setHeld({ id: card.instanceId, how: 'drag' }), []);
  const onDragEnd = useCallback(() => { setHeld(null); setOver(null); }, []);

  const highlight = (card: CardInstance, inDeck: boolean) => {
    if (!heldCard) return '';
    if (heldCard.instanceId === card.instanceId) return 'selected';
    if (interactionOf(heldCard, card)) return 'target';
    return held!.how === 'tap' && !(inDeck && !heldCard.isOneTimeUse) ? 'dim' : '';
  };

  // -------------------------------------------------------------- rolling

  const doRoll = (tier: 'low' | 'high', count: number) => {
    const result = game.roll(tier, count);
    if (!result) return;
    // Merge after revealing, so the cards you see are the cards you rolled.
    setRoll(result);
  };
  const closeRoll = () => {
    setRoll(null);
    if (game.state.autoMerge) game.mergeAll();
  };
  const rolls = [
    { tier: 'low' as const, count: PACK_SIZE, title: `Open a pack of ${PACK_SIZE}`, note: 'Mostly common and uncommon', cost: game.packPrice(), mystic: false },
    { tier: 'high' as const, count: 1, title: 'Turn the Window', note: 'One card, rare or better', cost: HIGH_ROLL_COST, mystic: true },
    { tier: 'high' as const, count: PACK_SIZE, title: `Turn it ${PACK_SIZE} times`, note: 'All rare or better', cost: HIGH_ROLL_COST * PACK_SIZE, mystic: true },
  ];

  const claimable = state.achievements.filter(a => a.achieved && !a.redeemed).length;
  const ownedIds = [...state.inventory, ...state.deck].filter(c => c !== null).map(c => c.id);
  const duplicates = ownedIds.length - new Set(ownedIds).size;
  const sheetCard = open?.view === 'card' && open.instanceId ? game.find(open.instanceId) : undefined;
  const deckIds = state.deck.filter(c => c !== null).map(c => c.id);
  const reward = prestigeReward(state.cookies);
  const hint = !ownedIds.length
    ? state.cookies < game.packPrice() ? 'Click the cookie until you can afford your first pack.' : 'You can afford a pack. Open it.'
    : !deckIds.length ? 'Tap a card below and place it in your deck. Cards only work while they are in the deck.' : null;

  return (
    <div className="app">
      <aside className="oven">
        <h1>Gacha Clicker</h1>
        <div className="bank" aria-live="off">
          <strong>{formatNumber(state.cookies < 1000 ? Math.floor(state.cookies) : state.cookies)}</strong> <span>cookies</span>
          <p><b>{formatNumber(stats.cps)}</b> per second, <b>{formatNumber(Math.max(1, stats.click))}</b> per click</p>
          <p className="mystical"><img className="coin" src={mysticUrl} alt="" /> <b>{state.mystical.toLocaleString('en')}</b> mystical</p>
        </div>
        <CookiePanel game={game} />
        <Effects game={game} />
      </aside>

      <main>
        <nav>
          <button type="button" onClick={() => setOpen({ view: 'window' })}><WindowIcon /> <span>Great Window</span> <em>{state.discovered.length}/66</em></button>
          <button type="button" onClick={() => setOpen({ view: 'achievements' })}><TrophyIcon /> <span>Achievements</span> {claimable > 0 && <em className="alert">{claimable}</em>}</button>
          <button type="button" onClick={() => setOpen({ view: 'prestige' })} className={reward ? 'ready' : ''}>Prestige {reward > 0 && <em className="alert">+{formatNumber(reward)}</em>}</button>
          <button type="button" className="square" onClick={() => setOpen({ view: 'menu' })} aria-label="Menu"><MenuIcon /></button>
        </nav>

        <section className="deck-area" aria-label="Deck">
          <div className="deck">
            {Array.from({ length: DECK_SIZE }, (_, i) => {
              const card = state.deck[i];
              const bond = stats.bonds.find(b => b.index === i);
              return (
                <Fragment key={i}>
                  {i >= state.activeSlots
                    ? <button type="button" className="slot locked" disabled={i > state.activeSlots || state.cookies < slotCost(i + 1)} onClick={() => game.buySlot()}
                      aria-label={`Unlock deck slot ${i + 1} for ${formatNumber(slotCost(i + 1))} cookies`}>
                      <LockIcon /><span>{formatNumber(slotCost(i + 1)).replace('.00', '')}</span>
                    </button>
                    : <div className={`slot ${over === `d${i}` ? 'over' : ''}`} {...zone(`d${i}`, id => (card ? dropOnCard(id, card) : game.place(id, i)))}>
                      {card
                        ? <CardView card={card} cps={stats.cards[i]!.cps} silenced={stats.cards[i]!.silenced} state={highlight(card, true)} onClick={onCardClick} onDragStart={onDragStart} onDragEnd={onDragEnd} />
                        : <span className="empty">Empty</span>}
                    </div>}
                  {i < DECK_SIZE - 1 && (
                    <span className={`joint ${bond ? 'bonded' : ''} ${bond?.named ? 'named' : ''}`} title={bond ? bond.named ? `${bond.named.name}: ${bond.named.text}` : 'Bonded' : undefined}>
                      {bond && <LinkIcon />}
                    </span>
                  )}
                </Fragment>
              );
            })}
          </div>
          {hint && <p className="hint">{hint}</p>}
        </section>

        <section className="rolls" aria-label="Get cards">
          {rolls.map(r => {
            const blocked = game.rollBlocked(r.tier, r.count);
            return (
              <button type="button" key={r.title} className={`roll-button ${r.mystic ? 'mystic' : ''}`} disabled={!!blocked} onClick={() => doRoll(r.tier, r.count)}>
                <b>{r.title}</b>
                <span>{blocked?.startsWith('Needs') ? blocked : r.note}</span>
                <em>{formatNumber(r.cost)} {r.mystic ? <img className="coin" src={mysticUrl} alt="mystical cookies" /> : 'cookies'}</em>
              </button>
            );
          })}
        </section>

        <section className="collection" aria-label="Collection">
          <header>
            <h2>Collection <span>{state.inventory.length}/{MAX_INVENTORY}</span></h2>
            <button type="button" disabled={!duplicates} onClick={() => game.mergeAll()}>Merge duplicates</button>
            <label className="switch"><input type="checkbox" checked={state.autoMerge} onChange={() => game.toggleAutoMerge()} /> <span>Merge automatically</span></label>
          </header>
          <div className="grid">
            {state.inventory.map(card => (
              <div key={card.instanceId} className={`cell ${over === card.instanceId ? 'over' : ''}`} {...zone(card.instanceId, id => dropOnCard(id, card))}>
                <CardView card={card} cps={card.currentCps * cardPower(card)} state={highlight(card, false)} bondable={deckIds.some(id => touches(id, card.id))} onClick={onCardClick} onDragStart={onDragStart} onDragEnd={onDragEnd} />
              </div>
            ))}
            {Array.from({ length: Math.max(0, MAX_INVENTORY - state.inventory.length) }, (_, i) => (
              <div key={i} className="cell empty" {...zone('empty', id => game.unequip(id))} />
            ))}
          </div>
        </section>
      </main>

      {heldCard && held?.how === 'drag' && (
        <div className={`recycle-drop ${over === 'bin' ? 'over' : ''}`} {...zone('bin', id => game.recycle(id))}>
          <RecycleIcon /> Drop here to recycle{recycleReward(heldCard) ? ` for ${recycleReward(heldCard)} mystical` : ''}
        </div>
      )}
      {heldCard && held?.how === 'tap' && (
        <div className="banner" role="status">
          <img src={THUMBS[heldCard.id]} alt="" />
          <span>{heldCard.isOneTimeUse || firstTarget(game, heldCard)
            ? `Pick a glowing card to ${VERBS[firstTarget(game, heldCard) ?? 'boost']}${heldCard.isOneTimeUse ? '' : ', or a deck card to swap with'}.`
            : 'Pick the deck card to swap with.'}</span>
          <button type="button" onClick={() => setHeld(null)}>Cancel</button>
        </div>
      )}
      {notice && <div className="toast" role="status" key={notice.key}>{notice.cardId && <img src={THUMBS[notice.cardId]} alt="" />}{notice.text}</div>}

      {roll && (
        <RollStage
          key={roll.cards[0].instanceId}
          result={roll}
          onClose={closeRoll}
          again={{
            label: `Again for ${formatNumber(roll.tier === 'low' ? game.packPrice() : HIGH_ROLL_COST * roll.cards.length)} ${roll.tier === 'low' ? 'cookies' : 'mystical'}`,
            blocked: game.rollBlocked(roll.tier, roll.cards.length),
            onRoll: () => { closeRoll(); doRoll(roll.tier, roll.cards.length); },
          }}
        />
      )}
      {open?.view === 'window' && <GreatWindow discovered={state.discovered} onClose={() => setOpen(null)} onOpen={cardId => setOpen({ view: 'card', cardId, back: 'window' })} />}
      {open?.view === 'achievements' && <Achievements game={game} onClose={() => setOpen(null)} />}
      {open?.view === 'card' && (!open.instanceId || sheetCard) && (
        <CardSheet
          key={open.instanceId ?? open.cardId}
          game={game}
          card={sheetCard}
          cardId={open.cardId}
          onClose={() => setOpen(open.back ? { view: open.back } : null)}
          onTarget={card => { setOpen(null); setHeld({ id: card.instanceId, how: 'tap' }); }}
          onOpen={cardId => setOpen({ view: 'card', cardId, back: open.back })}
        />
      )}
      {open?.view === 'prestige' && (
        <Dialog title="Prestige" className="small" onClose={() => setOpen(null)}>
          {reward
            ? <p>Trade everything for <b>{formatNumber(reward)} mystical cookies</b>. Your cookies, deck slots and cards go, except cards protected by Storage. The Great Window stays lit.</p>
            : <p>Prestige turns your cookies into mystical cookies and starts you over. You need {formatNumber(PRESTIGE_MIN)} cookies first.</p>}
          <footer>
            <button type="button" onClick={() => setOpen(null)}>Not yet</button>
            <button type="button" className="primary" disabled={!reward} onClick={() => { game.prestige(); setOpen(null); }}>Prestige</button>
          </footer>
        </Dialog>
      )}
      {open?.view === 'menu' && (
        <Dialog title="How it works" className="small" onClose={() => setOpen(null)}>
          <ul className="rules">
            <li><b>Deck.</b> Only the six cards in your deck work. Order matters.</li>
            <li><b>Bonds.</b> Cards that touch in the Great Window bond when they sit side by side: both make x1.5. Some pairs have a name and a bonus on top. A gold dot marks cards that would bond with your deck.</li>
            <li><b>Merging.</b> Combine copies to level a card up and double what it makes.</li>
            <li><b>Mystical cookies.</b> Earn them from achievements, recycling rare cards and prestige.</li>
          </ul>
          <footer><button type="button" className="danger" onClick={() => setOpen({ view: 'reset' })}>Erase my save</button></footer>
        </Dialog>
      )}
      {open?.view === 'reset' && (
        <Dialog title="Erase your save?" className="small" onClose={() => setOpen(null)}>
          <p>This deletes every card, cookie, achievement and window pane. It cannot be undone.</p>
          <footer>
            <button type="button" className="primary" onClick={() => setOpen(null)}>Keep playing</button>
            <button type="button" className="danger" onClick={() => { game.reset(); setOpen(null); }}>Erase everything</button>
          </footer>
        </Dialog>
      )}
    </div>
  );
}

function firstTarget(game: Game, card: CardInstance): Interaction | null {
  for (const other of [...game.state.inventory, ...game.state.deck]) {
    const kind = other && interactionOf(card, other);
    if (kind) return kind;
  }
  return null;
}
