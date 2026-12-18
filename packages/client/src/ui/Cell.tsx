import { BOARD } from '@kyiv/engine';
import { cellPos } from '../lib/board.ts';
import { GROUP_COLOR, NO_PHOTO, PLAYER_COLORS } from '../model/constants.ts';
import type { GameView } from '../model/types.ts';

type Props = { index: number; game: GameView; onSelect: (i: number) => void };

export function Cell({ index, game, onSelect }: Props) {
  const c = BOARD[index]!;
  const { row, col } = cellPos(index);
  const prop = game.props[index];
  const ownerIdx = prop ? game.players.findIndex((p) => p.id === prop.owner) : -1;
  const here = game.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.bankrupt && p.pos === index);
  const side = index % 10 === 0 ? 'corner' : index < 10 ? 'bottom' : index < 20 ? 'left' : index < 30 ? 'top' : 'right';

  return (
    <button
      className={`cell ${side} ${prop?.mortgaged ? 'mortgaged' : ''}`}
      style={{ gridRow: row, gridColumn: col, borderColor: ownerIdx >= 0 ? PLAYER_COLORS[ownerIdx] : undefined }}
      onClick={() => onSelect(index)}
      aria-label={c.name}
    >
      {NO_PHOTO.has(c.slug) ? (
        <span className={`icon ${c.kind}`}>{c.kind === 'tax' ? '₴' : c.kind === 'chance' ? '?' : '♥'}</span>
      ) : (
        <img src={`/img/${c.slug}.webp`} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />
      )}
      {c.kind === 'street' && <span className="strip" style={{ background: GROUP_COLOR[c.group] }} />}
      <span className="name">{c.name}</span>
      {prop && prop.houses > 0 && (
        <span className={prop.houses === 5 ? 'houses hotel' : 'houses'}>{prop.houses === 5 ? 'H' : prop.houses}</span>
      )}
      {here.length > 0 && (
        <span className="tokens">
          {here.map(({ p, i }) => (
            <span key={p.id} className="token" style={{ background: PLAYER_COLORS[i] }} title={p.name} />
          ))}
        </span>
      )}
    </button>
  );
}
