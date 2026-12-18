import { BOARD } from '@kyiv/engine';
import type { GameView } from '../model/types.ts';
import { Cell } from './Cell.tsx';

type Props = { game: GameView; onSelect: (i: number) => void };

export function Board({ game, onSelect }: Props) {
  const turn = game.players[game.turn]!;
  return (
    <div className="board-wrap">
      <div className="board">
        {BOARD.map((_, i) => (
          <Cell key={i} index={i} game={game} onSelect={onSelect} />
        ))}
        <div className="center">
          <div className="brand">Київський магнат</div>
          {game.dice && (
            <div className="dice" aria-label={`Кубики: ${game.dice[0]} і ${game.dice[1]}`}>
              <span>{game.dice[0]}</span>
              <span>{game.dice[1]}</span>
            </div>
          )}
          <div className="small">Хід: {turn.name}</div>
          {game.card && (
            <div className={`chance-card ${game.card.deck}`}>
              <b>{game.card.deck === 'chance' ? 'Шанс' : 'Громада'}</b>
              {game.card.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
