import mysticUrl from '../art/mystic.webp';
import type { Game } from '../game/store';
import { Dialog } from './Dialog';

export function Achievements({ game, onClose }: { game: Game; onClose: () => void }) {
  const rank = (a: { achieved: boolean; redeemed: boolean }) => (a.redeemed ? 2 : a.achieved ? 0 : 1);
  const list = [...game.state.achievements].sort((a, b) => rank(a) - rank(b));
  return (
    <Dialog title="Achievements" className="achievements" onClose={onClose}>
      <ul>
        {list.map(a => (
          <li key={a.id} className={a.redeemed ? 'done' : a.achieved ? 'ready' : ''}>
            <div><b>{a.name}</b><span>{a.description}</span></div>
            {a.redeemed
              ? <span className="reward">Claimed</span>
              : a.achieved
                ? <button type="button" className="primary" onClick={() => game.claim(a.id)}>Claim {a.reward} <img className="coin" src={mysticUrl} alt="mystical cookies" /></button>
                : <span className="reward">{a.reward} <img className="coin" src={mysticUrl} alt="mystical cookies" /></span>}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
