import { describe, expect, test } from 'vitest';
import { BOARD, GO_SALARY, START_CASH } from './board.ts';
import { createGame, dispatch, GameError, publicView, rentFor } from './game.ts';
import type { Action, State } from './types.ts';

const two = () => createGame([{ id: 'a', name: 'Аня' }, { id: 'b', name: 'Богдан' }], 1);
const err = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof GameError) return e.message;
    throw e;
  }
  return 'NO_ERROR';
};
/** Підбирає стан RNG, за якого наступний кидок дасть саме ці кубики. */
function rollAs(s: State, by: string, d1: number, d2: number) {
  for (let x = 0; x < 100_000; x++) {
    const r = dispatch({ ...s, rng: x }, by, { type: 'roll' });
    if (r.dice?.[0] === d1 && r.dice[1] === d2) return r;
  }
  throw new Error('no seed');
}
const own = (s: State, owner: string, ...cells: number[]) => {
  for (const i of cells) s.props[i] = { owner, houses: 0, mortgaged: false };
  return s;
};

describe('кімната', () => {
  test('2–5 гравців', () => {
    expect(err(() => createGame([{ id: 'a', name: 'A' }], 1))).toBe('BAD_PLAYER_COUNT');
    const six = [...'abcdef'].map((id) => ({ id, name: id }));
    expect(err(() => createGame(six, 1))).toBe('BAD_PLAYER_COUNT');
    expect(createGame(six.slice(0, 5), 1).players).toHaveLength(5);
  });

  test('publicView ховає колоди й RNG', () => {
    const v = publicView(two());
    expect(v).not.toHaveProperty('decks');
    expect(v).not.toHaveProperty('rng');
  });
});

describe('хід і купівля', () => {
  test('хід поза чергою відхиляється, стан не змінюється', () => {
    const s = two();
    expect(err(() => dispatch(s, 'b', { type: 'roll' }))).toBe('NOT_YOUR_TURN');
    expect(s.players[0]!.pos).toBe(0);
  });

  test('кидок → купівля → кінець ходу', () => {
    let s = rollAs(two(), 'a', 1, 2); // 3 → Борщагівка
    expect(s.phase).toEqual({ t: 'buy', cell: 3 });
    s = dispatch(s, 'a', { type: 'buy' });
    expect(s.props[3]?.owner).toBe('a');
    expect(s.players[0]!.cash).toBe(START_CASH - 80);
    s = dispatch(s, 'a', { type: 'endTurn' });
    expect(s.turn).toBe(1);
  });

  test('купівля без грошей → NO_CASH', () => {
    const s = rollAs(two(), 'a', 1, 2);
    s.players[0]!.cash = 10;
    expect(err(() => dispatch(s, 'a', { type: 'buy' }))).toBe('NO_CASH');
  });

  test('рента ×2 за повну групу, гроші йдуть власнику', () => {
    const s = own(two(), 'b', 1, 3);
    s.players[0]!.pos = 0;
    const r = rollAs(s, 'a', 1, 2);
    const rent = BOARD[3]!.kind === 'street' ? BOARD[3]!.rent[0]! * 2 : 0;
    expect(r.players[0]!.cash).toBe(START_CASH - rent);
    expect(r.players[1]!.cash).toBe(START_CASH + rent);
  });

  test('прохід Старту дає зарплату', () => {
    const s = two();
    s.players[0]!.pos = 38;
    const r = rollAs(s, 'a', 2, 3); // 38+5 = 3
    expect(r.players[0]!.cash).toBe(START_CASH + GO_SALARY);
  });

  test('дубль дає ще кидок, три дублі → СІЗО', () => {
    let s = rollAs(two(), 'a', 1, 1);
    if (s.phase.t === 'buy') s = dispatch(s, 'a', { type: 'decline' });
    if (s.phase.t === 'auction') s = dispatch(s, null, { type: 'timeout' });
    s = dispatch(s, 'a', { type: 'endTurn' });
    expect(s.turn).toBe(0);
    expect(s.phase.t).toBe('roll');
    s.doubles = 2;
    s = rollAs(s, 'a', 2, 2);
    expect(s.players[0]).toMatchObject({ inJail: true, pos: 10 });
  });

  test('СІЗО: третя невдала спроба — штраф 50 і вихід', () => {
    let s = two();
    Object.assign(s.players[0]!, { inJail: true, jailTurns: 2, pos: 10 });
    s = rollAs(s, 'a', 1, 2);
    expect(s.players[0]).toMatchObject({ inJail: false, pos: 10, cash: START_CASH - 50 });
    expect(s.phase.t).toBe('end');
  });
});

describe('аукціон', () => {
  test('відмова → аукціон, низька ставка відхиляється, таймер продає', () => {
    let s = rollAs(two(), 'a', 1, 2);
    s = dispatch(s, 'a', { type: 'decline' });
    expect(s.phase).toMatchObject({ t: 'auction', cell: 3 });
    s = dispatch(s, 'b', { type: 'bid', amount: 30 });
    expect(err(() => dispatch(s, 'a', { type: 'bid', amount: 35 }))).toBe('BID_TOO_LOW');
    expect(err(() => dispatch(s, 'a', { type: 'bid', amount: 99_999 }))).toBe('NO_CASH');
    expect(err(() => dispatch(s, 'a', { type: 'timeout' }))).toBe('SYSTEM_ONLY');
    s = dispatch(s, null, { type: 'timeout' });
    expect(s.props[3]?.owner).toBe('b');
    expect(s.players[1]!.cash).toBe(START_CASH - 30);
    expect(s.phase.t).toBe('end');
  });
});

describe('будинки і застава', () => {
  test('будувати лише на повній групі й рівномірно', () => {
    let s = own(two(), 'a', 1);
    expect(err(() => dispatch(s, 'a', { type: 'build', cell: 1 }))).toBe('NEED_FULL_GROUP');
    s = own(s, 'a', 3);
    s = dispatch(s, 'a', { type: 'build', cell: 1 });
    expect(err(() => dispatch(s, 'a', { type: 'build', cell: 1 }))).toBe('BUILD_EVENLY');
    s = dispatch(s, 'a', { type: 'build', cell: 3 });
    expect(rentFor(s, 1)).toBe(BOARD[1]!.kind === 'street' ? BOARD[1]!.rent[1] : -1);
    expect(err(() => dispatch(s, 'a', { type: 'mortgage', cell: 1 }))).toBe('HAS_HOUSES');
  });

  test('застава +50%, викуп 110%', () => {
    let s = own(two(), 'a', 5); // вокзал 200
    s = dispatch(s, 'a', { type: 'mortgage', cell: 5 });
    expect(s.players[0]!.cash).toBe(START_CASH + 100);
    s = dispatch(s, 'a', { type: 'unmortgage', cell: 5 });
    expect(s.players[0]!.cash).toBe(START_CASH + 100 - 110);
    expect(err(() => dispatch(s, 'b', { type: 'mortgage', cell: 5 }))).toBe('NOT_OWNER');
  });
});

describe('угоди', () => {
  test('прийнята угода міняє рівно те, що в пропозиції', () => {
    let s = own(own(two(), 'a', 1), 'b', 5);
    s = dispatch(s, 'a', { type: 'propose', to: 'b', give: { cash: 100, cells: [1] }, get: { cash: 0, cells: [5] } });
    expect(err(() => dispatch(s, 'a', { type: 'acceptTrade' }))).toBe('NOT_YOUR_TRADE');
    s = dispatch(s, 'b', { type: 'acceptTrade' });
    expect(s.props[1]?.owner).toBe('b');
    expect(s.props[5]?.owner).toBe('a');
    expect(s.players.map((p) => p.cash)).toEqual([START_CASH - 100, START_CASH + 100]);
    expect(s.trade).toBeNull();
  });

  test('клітинку з групи з будинками не можна віддати', () => {
    const s = own(two(), 'a', 1, 3);
    s.props[3]!.houses = 1;
    const a: Action = { type: 'propose', to: 'b', give: { cash: 0, cells: [1] }, get: { cash: 0, cells: [] } };
    expect(err(() => dispatch(s, 'a', a))).toBe('HAS_HOUSES');
  });
});

describe('борг і банкрутство', () => {
  test('не вистачає на ренту → борг → застава → сплата', () => {
    let s = own(own(two(), 'b', 3), 'a', 5);
    s.players[0]!.cash = 2;
    s = rollAs(s, 'a', 1, 2);
    expect(s.phase).toMatchObject({ t: 'debt', creditor: 'b' });
    expect(err(() => dispatch(s, 'a', { type: 'payDebt' }))).toBe('NO_CASH');
    s = dispatch(s, 'a', { type: 'mortgage', cell: 5 });
    s = dispatch(s, 'a', { type: 'payDebt' });
    expect(s.phase.t).toBe('end');
  });

  test('банкрутство перед гравцем: майно і гроші — кредитору, гра закінчується', () => {
    let s = own(own(two(), 'b', 3), 'a', 5);
    s.players[0]!.cash = 2;
    s = rollAs(s, 'a', 1, 2);
    s = dispatch(s, 'a', { type: 'bankrupt' });
    expect(s.props[5]?.owner).toBe('b');
    expect(s.phase).toEqual({ t: 'over', winner: 'b' });
    expect(err(() => dispatch(s, 'b', { type: 'roll' }))).toBe('GAME_OVER');
  });

  test('обрив гравця (kick) поза його ходом: майно повертається банку, хід триває', () => {
    const s3 = createGame([..."abc"].map((id) => ({ id, name: id })), 1);
    const s = dispatch(own(s3, 'b', 5), null, { type: 'kick', player: 'b' });
    expect(s.props[5]).toBeUndefined();
    expect(s.turn).toBe(0);
    expect(s.players[1]!.bankrupt).toBe(true);
  });
});

test('симуляція: 300 ігор випадковими діями без падінь і з цілими інваріантами', () => {
  const ids = [...'abcde'];
  for (let g = 0; g < 300; g++) {
    let seed = g * 7919 + 1;
    const r = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    const players = ids.slice(0, 2 + (g % 4)).map((id) => ({ id, name: id }));
    let s = createGame(players, g);
    for (let step = 0; step < 3000 && s.phase.t !== 'over'; step++) {
      const by = players[r(players.length)]!.id;
      const cell = r(40);
      const actions: Action[] = [
        { type: 'roll' }, { type: 'buy' }, { type: 'decline' }, { type: 'endTurn' }, { type: 'payDebt' },
        { type: 'payJail' }, { type: 'useJailCard' }, { type: 'bid', amount: 10 * (1 + r(40)) },
        { type: 'build', cell }, { type: 'sell', cell }, { type: 'mortgage', cell }, { type: 'unmortgage', cell },
        { type: 'propose', to: players[r(players.length)]!.id, give: { cash: r(100), cells: [cell] }, get: { cash: 0, cells: [] } },
        { type: 'acceptTrade' }, { type: 'rejectTrade' }, { type: r(50) ? 'bankrupt' : 'roll' },
      ];
      try {
        s = r(5) === 0 ? dispatch(s, null, { type: 'timeout' }) : dispatch(s, by, actions[r(actions.length)]!);
      } catch (e) {
        if (!(e instanceof GameError)) throw e;
      }
      const broken =
        s.players.some((p) => !Number.isInteger(p.cash) || p.cash < 0 || p.pos < 0 || p.pos >= 40) ||
        Object.values(s.props).some(
          (pr) => pr.houses < 0 || pr.houses > 5 || s.players.find((p) => p.id === pr.owner)?.bankrupt !== false,
        );
      if (broken) throw new Error(`invariant broken: game ${g}, step ${step}`);
    }
  }
}, 60_000);
