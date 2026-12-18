import { BOARD, type Action, type Trade } from '@kyiv/engine';
import { money } from '../lib/board.ts';
import type { GameView } from '../model/types.ts';

type Props = { game: GameView; trade: Trade; me: string; act: (a: Action) => void };

export function TradeOffer({ game, trade, me, act }: Props) {
  const name = (id: string) => game.players.find((p) => p.id === id)!.name;
  const list = (o: Trade['give']) =>
    [...o.cells.map((i) => BOARD[i]!.name), o.cash > 0 && money(o.cash)].filter(Boolean).join(', ') || 'нічого';
  const party = trade.from === me || trade.to === me;

  return (
    <div className="trade card">
      <b>
        Угода: {name(trade.from)} → {name(trade.to)}
      </b>
      <p className="small">
        {name(trade.from)} дає: {list(trade.give)}
        <br />
        {name(trade.to)} дає: {list(trade.get)}
      </p>
      {party && (
        <div className="row">
          {trade.to === me && <button onClick={() => act({ type: 'acceptTrade' })}>Прийняти</button>}
          <button className="secondary" onClick={() => act({ type: 'rejectTrade' })}>
            {trade.to === me ? 'Відхилити' : 'Скасувати'}
          </button>
        </div>
      )}
    </div>
  );
}
