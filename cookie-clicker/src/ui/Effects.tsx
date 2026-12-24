import type { Game } from '../game/store';
import { formatNumber, hasCard } from '../game/engine';

const CRYSTALS = { ruby: 'Ruby: clicks x3', sapphire: 'Sapphire: CPS x2', amber: 'Amber: +25% crit' };

/** Everything the deck is doing right now, in words. */
export function Effects({ game }: { game: Game }) {
  const { state: s, stats } = game;
  const { buffs } = stats;
  const totals = [
    buffs.cps !== 1 && ['All CPS', `x${formatNumber(round(buffs.cps))}`],
    buffs.onClick !== 1 && ['Click power', `x${formatNumber(round(buffs.onClick))}`],
    buffs.critRate !== 0 && ['Crit chance', `+${Math.round(buffs.critRate * 100)}%`],
    buffs.critMultiplier !== 1 && ['Crit damage', `x${formatNumber(round(buffs.critMultiplier))}`],
    buffs.luck !== 0 && ['Luck', `+${buffs.luck}`],
    buffs.sacrificeMultiplier !== 1 && ['Merging', `x${formatNumber(round(buffs.sacrificeMultiplier))}`],
  ].filter(Boolean) as [string, string][];

  const live = [
    s.crystal && `${CRYSTALS[s.crystal.kind]}, ${Math.ceil(s.crystal.left)}s left`,
    hasCard(s.deck, 'crystalCave') && !s.crystal && `Next crystal in ${10 - s.crystalClicks} clicks`,
    s.coin.side && `Coin shows ${s.coin.side}, next flip in ${Math.ceil(s.coin.left)}s`,
    hasCard(s.deck, 'berserker') && `Rage ${Math.round(s.rage)}/50`,
    hasCard(s.deck, 'goldenGarden') && `Garden grown ${Math.min(100, Math.floor(s.gardenSeconds / 3))}%`,
    hasCard(s.deck, 'afterlife') && `${Math.min(100, s.souls)}/100 souls`,
    s.scholarTimer !== null && `Scholar breaks through in ${Math.ceil(s.scholarTimer)}s`,
    stats.sets.some(x => x.set.name === 'Celestial' && x.active) && `Mystical cookie in ${Math.ceil(10 - s.celestialTimer)}s`,
  ].filter(Boolean) as string[];

  if (!totals.length && !live.length && !stats.bonds.length && !stats.sets.length) return null;
  return (
    <div className="effects">
      {totals.length > 0 && (
        <dl className="totals">{totals.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      )}
      <ul>
        {stats.bonds.filter(b => b.named).map(b => (
          <li key={b.index} className="bond"><b>{b.named!.name}</b> {b.named!.text}</li>
        ))}
        {stats.sets.map(({ set, count, active }) => (
          <li key={set.name} className={active ? 'on' : ''}><b>{set.name} {Math.min(count, set.required)}/{set.required}</b> {set.text}</li>
        ))}
        {live.map(text => <li key={text.replace(/\d+/g, '')} className="live">{text}</li>)}
      </ul>
    </div>
  );
}

const round = (n: number) => Math.round(n * 100) / 100;
