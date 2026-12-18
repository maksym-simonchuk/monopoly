import { useEffect, useRef } from 'react';
import { BOARD, rentFor, type Action } from '@kyiv/engine';
import { money, priceOf } from '../lib/board.ts';
import { GROUP_COLOR, NO_PHOTO } from '../model/constants.ts';
import type { GameView } from '../model/types.ts';

type Props = { cell: number; game: GameView; me: string; act: (a: Action) => void; onClose: () => void };

const RENT_LABELS = ['Рента', 'З 1 будинком', 'З 2 будинками', 'З 3 будинками', 'З 4 будинками', 'З готелем'];

export function CellSheet({ cell, game, me, act, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const c = BOARD[cell]!;
  const prop = game.props[cell];
  const owner = prop && game.players.find((p) => p.id === prop.owner);
  const mine = prop?.owner === me;
  const rentNow = prop ? rentFor(game, cell) : 0;

  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      {!NO_PHOTO.has(c.slug) && <img src={`/img/${c.slug}.webp`} alt={c.name} className="photo" />}
      <div className="stack pad">
        <h2>
          {c.kind === 'street' && <span className="dot" style={{ background: GROUP_COLOR[c.group] }} />}
          {c.name}
        </h2>
        {'price' in c && (
          <p>
            Ціна {money(c.price)}
            {owner ? ` · власник ${owner.name}` : ' · нічия'}
            {prop?.mortgaged && ' · у заставі'}
          </p>
        )}
        {c.kind === 'street' && (
          <table className="rents">
            <tbody>
              {c.rent.map((r, i) => (
                <tr key={i} className={prop && !prop.mortgaged && prop.houses === i ? 'now' : ''}>
                  <td>{RENT_LABELS[i]}</td>
                  <td>{money(r)}</td>
                </tr>
              ))}
              <tr>
                <td>Будинок коштує</td>
                <td>{money(c.houseCost)}</td>
              </tr>
            </tbody>
          </table>
        )}
        {c.kind === 'station' && <p>Рента 25 / 50 / 100 / 200 ₴ залежно від кількості вокзалів у власника.</p>}
        {c.kind === 'utility' && <p>Рента: кубики ×4, або ×10, якщо в одного власника обидві.</p>}
        {c.kind === 'tax' && <p>Сплати {money(c.amount)} банку.</p>}
        {prop && !mine && <p>Зараз рента: {money(rentNow)}</p>}
        {mine && (
          <div className="row">
            {c.kind === 'street' && (
              <>
                <button onClick={() => act({ type: 'build', cell })}>Будувати</button>
                <button className="secondary" onClick={() => act({ type: 'sell', cell })}>
                  Продати будинок
                </button>
              </>
            )}
            {prop.mortgaged ? (
              <button className="secondary" onClick={() => act({ type: 'unmortgage', cell })}>
                Викупити ({money(Math.ceil((priceOf(cell) * 55) / 100))})
              </button>
            ) : (
              <button className="secondary" onClick={() => act({ type: 'mortgage', cell })}>
                Закласти (+{money(priceOf(cell) / 2)})
              </button>
            )}
          </div>
        )}
        <button className="ghost" onClick={() => ref.current?.close()}>
          Закрити
        </button>
      </div>
    </dialog>
  );
}
