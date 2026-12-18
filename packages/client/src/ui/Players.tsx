import { money } from '../lib/board.ts';
import { PLAYER_COLORS } from '../model/constants.ts';
import type { GameView } from '../model/types.ts';

type Props = { game: GameView; online: Set<string>; me: string };

export function Players({ game, online, me }: Props) {
  return (
    <ul className="players">
      {game.players.map((p, i) => (
        <li key={p.id} className={[i === game.turn && 'active', p.bankrupt && 'out'].filter(Boolean).join(' ')}>
          <span className="dot" style={{ background: PLAYER_COLORS[i] }} />
          <span className="pname">
            {p.name}
            {p.id === me && ' (ти)'}
          </span>
          <span className="cash">{p.bankrupt ? 'банкрут' : money(p.cash)}</span>
          <span className="tags small">
            {p.inJail && 'СІЗО '}
            {p.jailCards > 0 && `картка×${p.jailCards} `}
            {!online.has(p.id) && !p.bankrupt && 'офлайн'}
          </span>
        </li>
      ))}
    </ul>
  );
}
