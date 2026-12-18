import { useEffect, useRef, useState, type FormEvent } from 'react';
import { BOARD, type Action } from '@kyiv/engine';
import { money } from '../lib/board.ts';
import type { GameView } from '../model/types.ts';

type Props = { game: GameView; me: string; act: (a: Action) => void; onClose: () => void };

export function TradeDialog({ game, me, act, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const others = game.players.filter((p) => p.id !== me && !p.bankrupt);
  const [to, setTo] = useState(others[0]?.id ?? '');
  const [give, setGive] = useState<number[]>([]);
  const [get, setGet] = useState<number[]>([]);
  const [giveCash, setGiveCash] = useState(0);
  const [getCash, setGetCash] = useState(0);
  const self = game.players.find((p) => p.id === me)!;
  const them = game.players.find((p) => p.id === to);

  const cellsOf = (id: string) =>
    Object.entries(game.props)
      .filter(([, pr]) => pr.owner === id && pr.houses === 0)
      .map(([i]) => Number(i));
  const toggle = (list: number[], set: (x: number[]) => void, i: number) =>
    set(list.includes(i) ? list.filter((x) => x !== i) : [...list, i]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    act({ type: 'propose', to, give: { cash: giveCash, cells: give }, get: { cash: getCash, cells: get } });
    ref.current?.close();
  };

  const side = (title: string, id: string, chosen: number[], set: (x: number[]) => void, cash: number, setCash: (n: number) => void, max: number) => (
    <fieldset>
      <legend>{title}</legend>
      {cellsOf(id).map((i) => (
        <label key={i} className="check">
          <input type="checkbox" checked={chosen.includes(i)} onChange={() => toggle(chosen, set, i)} />
          {BOARD[i]!.name}
          {game.props[i]!.mortgaged && <span className="muted small"> (застава)</span>}
        </label>
      ))}
      <label>
        Гроші (до {money(max)})
        <input type="number" min={0} max={max} step={10} value={cash} onChange={(e) => setCash(Math.max(0, Math.floor(+e.target.value)))} />
      </label>
    </fieldset>
  );

  return (
    <dialog ref={ref} className="sheet" onClose={onClose}>
      <form className="stack pad" onSubmit={submit}>
        <h2>Угода</h2>
        <label>
          З ким
          <select
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setGet([]);
            }}
          >
            {others.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        {side('Ти віддаєш', me, give, setGive, giveCash, setGiveCash, self.cash)}
        {them && side(`${them.name} віддає`, to, get, setGet, getCash, setGetCash, them.cash)}
        <div className="row">
          <button disabled={!to || (give.length + get.length === 0 && giveCash + getCash === 0)}>Запропонувати</button>
          <button type="button" className="ghost" onClick={() => ref.current?.close()}>
            Скасувати
          </button>
        </div>
      </form>
    </dialog>
  );
}
