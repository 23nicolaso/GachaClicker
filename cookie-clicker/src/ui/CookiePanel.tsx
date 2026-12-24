import { useEffect, useRef, useState } from 'react';
import cookieUrl from '../art/cookie.webp';
import { formatNumber } from '../game/engine';
import type { FloatEvent, Game } from '../game/store';

type Floater = FloatEvent & { key: number; x: number; y: number };

export function CookiePanel({ game }: { game: Game }) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const next = useRef(0);

  useEffect(() => game.onFloat(event => {
    const key = next.current++;
    setFloaters(list => [...list.slice(-24), { ...event, key, x: Math.random() * 60 - 30, y: Math.random() * 40 - 25 }]);
    setTimeout(() => setFloaters(list => list.filter(f => f.key !== key)), 1300);
  }), [game]);

  return (
    <div className="cookie-stage">
      <button type="button" className="cookie" onClick={() => game.click()} aria-label="Bake a cookie">
        <img src={cookieUrl} alt="" draggable={false} width={640} height={640} />
      </button>
      {floaters.map(f => (
        <span key={f.key} className={`floater ${f.crit ? 'crit' : ''} ${f.mystical ? 'mystical' : ''}`} style={{ left: `${50 + f.x}%`, top: `${50 + f.y}%` }} aria-hidden="true">
          +{formatNumber(f.value)}{f.mystical ? ' mystical' : ''}
        </span>
      ))}
    </div>
  );
}
