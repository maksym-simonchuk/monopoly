import { useState } from 'react';
import type { Action } from '@kyiv/engine';
import type { GameView, RoomView } from '../model/types.ts';
import { Actions } from './Actions.tsx';
import { Board } from './Board.tsx';
import { CellSheet } from './CellSheet.tsx';
import { Log } from './Log.tsx';
import { Players } from './Players.tsx';
import { TradeDialog } from './TradeDialog.tsx';

type Props = { room: RoomView; game: GameView; me: string; act: (a: Action) => void; onLeave: () => void };

export function Game({ room, game, me, act, onLeave }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const [trading, setTrading] = useState(false);
  const online = new Set(room.seats.filter((s) => s.online).map((s) => s.id));

  return (
    <div className="game">
      <Board game={game} onSelect={setSelected} />
      <aside className="side">
        <Players game={game} online={online} me={me} />
        <Actions game={game} me={me} msLeft={room.msLeft} act={act} onTrade={() => setTrading(true)} onLeave={onLeave} />
        <Log lines={game.log} />
      </aside>
      {selected !== null && <CellSheet cell={selected} game={game} me={me} act={act} onClose={() => setSelected(null)} />}
      {trading && <TradeDialog game={game} me={me} act={act} onClose={() => setTrading(false)} />}
    </div>
  );
}
