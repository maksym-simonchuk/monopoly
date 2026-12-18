import { BOARD } from '@kyiv/engine';
import { cellPos, money } from '../lib/board.ts';
import { CELL_ICON, GROUP_COLOR, NO_PHOTO, PLAYER_COLORS } from '../model/constants.ts';
import type { GameView } from '../model/types.ts';

type Props = { index: number; game: GameView; onSelect: (i: number) => void };

export function Cell({ index, game, onSelect }: Props) {
  const c = BOARD[index]!;
  const { row, col } = cellPos(index);
  const prop = game.props[index];
  const ownerIdx = prop ? game.players.findIndex((p) => p.id === prop.owner) : -1;
  const here = game.players.map((p, i) => ({ p, i })).filter(({ p }) => !p.bankrupt && p.pos === index);
  const corner = index % 10 === 0;
  const side = corner ? 'corner' : index < 10 ? 'bottom' : index < 20 ? 'left' : index < 30 ? 'top' : 'right';
  const photo = !corner && !NO_PHOTO.has(c.slug);
  const icon = CELL_ICON[c.slug] ?? CELL_ICON[c.kind];
  const cls = ['cell', side, c.kind, photo && 'photo', prop?.mortgaged && 'mortgaged', ownerIdx >= 0 && 'owned'];

  return (
    <button
      className={cls.filter(Boolean).join(' ')}
      style={{ gridRow: row, gridColumn: col, '--owner': PLAYER_COLORS[ownerIdx] } as React.CSSProperties}
      onClick={() => onSelect(index)}
      aria-label={c.name}
    >
      {icon && (
        <span className="tile">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon} />
          </svg>
        </span>
      )}
      {photo && <img src={`/img/${c.slug}.webp`} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = 'none')} />}
      {c.kind === 'street' && (
        <span className="band" style={{ background: GROUP_COLOR[c.group] }}>
          {prop && prop.houses > 0 && (
            <span className={prop.houses === 5 ? 'houses hotel' : 'houses'}>
              {Array.from({ length: prop.houses === 5 ? 1 : prop.houses }, (_, k) => (
                <i key={k} />
              ))}
            </span>
          )}
        </span>
      )}
      <span className="name">
        {c.name}
        {'price' in c && !prop && <small>{money(c.price)}</small>}
      </span>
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
