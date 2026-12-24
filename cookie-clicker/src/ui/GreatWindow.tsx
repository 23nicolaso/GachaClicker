import { CARD_BY_ID, REALMS, WINDOW } from '../game/cards';
import { THUMBS } from './art';
import { Dialog } from './Dialog';

export function GreatWindow({ discovered, onOpen, onClose }: { discovered: string[]; onOpen: (id: string) => void; onClose: () => void }) {
  const known = new Set(discovered);
  return (
    <Dialog title="The Great Window" className="window-dialog" onClose={onClose}>
      <p className="lede">
        Every card is a pane of one window. You have lit <b>{known.size} of {WINDOW.flat().length}</b>.
        Finish a row and everything you make goes up 25%, for good.
      </p>
      <div className="window-scroll" tabIndex={0} role="group" aria-label="Window panes">
        <div className="window">
          {WINDOW.map((row, r) => {
            const found = row.filter(id => known.has(id)).length;
            return (
              <div key={REALMS[r]} className={`realm ${found === row.length ? 'complete' : ''}`}>
                <h3>{REALMS[r]} <span>{found}/{row.length}</span></h3>
                {row.map(id => known.has(id)
                  ? <button key={id} type="button" className="lit" onClick={() => onOpen(id)} aria-label={CARD_BY_ID[id].name} title={CARD_BY_ID[id].name}><img src={THUMBS[id]} alt="" loading="lazy" /></button>
                  : <span key={id} className="dark"><img src={THUMBS[id]} alt="" loading="lazy" /></span>)}
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
