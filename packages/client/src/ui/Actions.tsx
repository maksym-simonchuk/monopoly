import { BID_STEP, BOARD, JAIL_FINE, type Action } from '@kyiv/engine';
import { money, priceOf } from '../lib/board.ts';
import type { GameView } from '../model/types.ts';
import { Countdown } from './Countdown.tsx';
import { TradeOffer } from './TradeOffer.tsx';

type Props = {
  game: GameView;
  me: string;
  msLeft: number | null;
  act: (a: Action) => void;
  onTrade: () => void;
  onLeave: () => void;
};

export function Actions({ game, me, msLeft, act, onTrade, onLeave }: Props) {
  const { phase } = game;
  const turn = game.players[game.turn]!;
  const self = game.players.find((p) => p.id === me)!;
  const mine = turn.id === me;

  if (phase.t === 'over') {
    const winner = game.players.find((p) => p.id === phase.winner)!;
    return (
      <section className="actions">
        <h2>{winner.id === me ? 'Ти переміг!' : `Переміг ${winner.name}`}</h2>
        <button onClick={onLeave}>Нова гра</button>
      </section>
    );
  }

  return (
    <section className="actions" aria-live="polite">
      <div className="status">
        <span>{mine ? 'Твій хід' : `Ходить ${turn.name}`}</span>
        <Countdown msLeft={msLeft} />
      </div>

      {phase.t === 'auction' && (
        <div className="stack">
          <p>
            Аукціон: <b>{BOARD[phase.cell]!.name}</b>
            <br />
            {phase.bidder
              ? `Ставка ${money(phase.bid)} — ${game.players.find((p) => p.id === phase.bidder)!.name}`
              : 'Ставок ще немає'}
          </p>
          {!self.bankrupt && (
            <div className="row">
              {[BID_STEP, 50, 100].map((step) => (
                <button key={step} disabled={phase.bid + step > self.cash} onClick={() => act({ type: 'bid', amount: phase.bid + step })}>
                  +{step}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {mine && phase.t === 'roll' && (
        <div className="row">
          {turn.inJail && (
            <>
              <button className="secondary" disabled={turn.cash < JAIL_FINE} onClick={() => act({ type: 'payJail' })}>
                Вийти за {money(JAIL_FINE)}
              </button>
              {turn.jailCards > 0 && (
                <button className="secondary" onClick={() => act({ type: 'useJailCard' })}>
                  Картка виходу
                </button>
              )}
            </>
          )}
          <button onClick={() => act({ type: 'roll' })}>{turn.inJail ? 'Кинути на дубль' : 'Кинути кубики'}</button>
        </div>
      )}

      {mine && phase.t === 'buy' && (
        <div className="stack">
          <p>{BOARD[phase.cell]!.name} — нічия клітинка.</p>
          <div className="row">
            <button disabled={turn.cash < priceOf(phase.cell)} onClick={() => act({ type: 'buy' })}>
              Купити за {money(priceOf(phase.cell))}
            </button>
            <button className="secondary" onClick={() => act({ type: 'decline' })}>
              На аукціон
            </button>
          </div>
        </div>
      )}

      {mine && phase.t === 'debt' && (
        <div className="stack">
          <p>
            Треба заплатити <b>{money(phase.amount)}</b>. Закладай клітинки або продавай будинки: натисни на свою клітинку
            на полі.
          </p>
          <div className="row">
            <button disabled={turn.cash < phase.amount} onClick={() => act({ type: 'payDebt' })}>
              Заплатити
            </button>
            <button className="danger" onClick={() => act({ type: 'bankrupt' })}>
              Здатися
            </button>
          </div>
        </div>
      )}

      {mine && phase.t === 'end' && (
        <button onClick={() => act({ type: 'endTurn' })}>{game.extra && !turn.inJail ? 'Дубль! Кинути ще' : 'Завершити хід'}</button>
      )}

      {game.trade ? (
        <TradeOffer game={game} trade={game.trade} me={me} act={act} />
      ) : (
        !self.bankrupt && (
          <button className="secondary" onClick={onTrade}>
            Запропонувати угоду
          </button>
        )
      )}
    </section>
  );
}
