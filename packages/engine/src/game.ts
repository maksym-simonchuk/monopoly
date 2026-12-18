import { BID_STEP, BOARD, GO_SALARY, JAIL_CELL, JAIL_FINE, START_CASH } from './board.ts';
import { CARDS } from './cards.ts';
import type { Action, Cell, Deck, Offer, Player, State, Trade } from './types.ts';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

export class GameError extends Error {}
const fail = (code: string): never => {
  throw new GameError(code);
};

// mulberry32: детермінований, стан живе в State, тож гру можна відтворити
function rand(s: State, n: number) {
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
}

function shuffled(s: State, n: number) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = rand(s, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function createGame(players: { id: string; name: string }[], seed: number): State {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) fail('BAD_PLAYER_COUNT');
  const s: State = {
    players: players.map((p) => ({ ...p, cash: START_CASH, pos: 0, inJail: false, jailTurns: 0, jailCards: 0, bankrupt: false })),
    turn: 0,
    phase: { t: 'roll' },
    props: {},
    decks: { chance: [], community: [] },
    rng: seed >>> 0,
    dice: null,
    doubles: 0,
    extra: false,
    card: null,
    trade: null,
    log: [],
  };
  s.decks = { chance: shuffled(s, CARDS.chance.length), community: shuffled(s, CARDS.community.length) };
  return s;
}

/** Те, що бачать клієнти: без порядку колод і стану RNG. */
export function publicView({ decks: _d, rng: _r, ...rest }: State) {
  return rest;
}

const cur = (s: State) => s.players[s.turn]!;
const byId = (s: State, id: string) => s.players.find((p) => p.id === id) ?? fail('NO_PLAYER');
const log = (s: State, msg: string) => {
  s.log.push(msg);
  if (s.log.length > 50) s.log.shift();
};
const cell = (i: number): Cell => BOARD[i] ?? fail('BAD_CELL');
const priced = (i: number) => {
  const c = cell(i);
  return c.kind === 'street' || c.kind === 'station' || c.kind === 'utility' ? c : fail('NOT_PROPERTY');
};
const groupCells = (i: number) => {
  const c = cell(i);
  return c.kind === 'street' ? BOARD.flatMap((x, j) => (x.kind === 'street' && x.group === c.group ? [j] : [])) : [i];
};
const groupHasHouses = (s: State, i: number) => groupCells(i).some((j) => (s.props[j]?.houses ?? 0) > 0);
const countOwned = (s: Pick<State, 'props'>, owner: string, kind: Cell['kind']) =>
  BOARD.filter((c, j) => c.kind === kind && s.props[j]?.owner === owner).length;

export function rentFor(s: Pick<State, 'props' | 'dice'>, i: number): number {
  const pr = s.props[i];
  const c = priced(i);
  if (!pr || pr.mortgaged) return 0;
  if (c.kind === 'station') return 25 * 2 ** (countOwned(s, pr.owner, 'station') - 1);
  if (c.kind === 'utility') {
    const dice = s.dice ? s.dice[0] + s.dice[1] : 7;
    return dice * (countOwned(s, pr.owner, 'utility') === 2 ? 10 : 4);
  }
  if (pr.houses > 0) return c.rent[pr.houses]!;
  const fullGroup = groupCells(i).every((j) => s.props[j]?.owner === pr.owner);
  return c.rent[0]! * (fullGroup ? 2 : 1);
}

// ---------- рух і клітинки ----------

function charge(s: State, amount: number, creditor: string | null) {
  const p = cur(s);
  if (p.cash < amount) {
    s.phase = { t: 'debt', amount, creditor };
    log(s, `${p.name} винен ${amount}₴ — треба знайти гроші`);
    return;
  }
  p.cash -= amount;
  if (creditor) byId(s, creditor).cash += amount;
  log(s, `${p.name} платить ${amount}₴${creditor ? ` гравцю ${byId(s, creditor).name}` : ''}`);
}

function sendToJail(s: State, p: Player) {
  p.pos = JAIL_CELL;
  p.inJail = true;
  p.jailTurns = 0;
  s.extra = false;
  s.phase = { t: 'end' };
  log(s, `${p.name} — в СІЗО`);
}

function moveTo(s: State, target: number, passGo = true) {
  const p = cur(s);
  if (passGo && target < p.pos) {
    p.cash += GO_SALARY;
    log(s, `${p.name} проходить Старт: +${GO_SALARY}₴`);
  }
  p.pos = target;
  land(s);
}

function land(s: State) {
  const p = cur(s);
  const c = cell(p.pos);
  s.phase = { t: 'end' };
  log(s, `${p.name} → ${c.name}`);
  switch (c.kind) {
    case 'street':
    case 'station':
    case 'utility': {
      const pr = s.props[p.pos];
      if (!pr) s.phase = { t: 'buy', cell: p.pos };
      else if (pr.owner !== p.id && !pr.mortgaged) charge(s, rentFor(s, p.pos), pr.owner);
      return;
    }
    case 'tax':
      return charge(s, c.amount, null);
    case 'goToJail':
      return sendToJail(s, p);
    case 'chance':
    case 'community':
      return draw(s, c.kind);
  }
}

function draw(s: State, deck: Deck) {
  const p = cur(s);
  const idx = s.decks[deck].shift()!;
  s.decks[deck].push(idx);
  const card = CARDS[deck][idx]!;
  s.card = { deck, text: card.text };
  log(s, `${p.name}: «${card.text}»`);
  switch (card.do) {
    case 'money':
      if (card.amount > 0) p.cash += card.amount;
      else charge(s, -card.amount, null);
      return;
    case 'moveTo':
      return moveTo(s, card.cell);
    case 'moveBy':
      return moveTo(s, (p.pos + card.steps + BOARD.length) % BOARD.length, false);
    case 'jail':
      return sendToJail(s, p);
    case 'jailCard':
      p.jailCards++;
      return;
    case 'repairs': {
      const owned = Object.values(s.props).filter((pr) => pr.owner === p.id);
      const cost = owned.reduce((sum, pr) => sum + (pr.houses === 5 ? card.hotel : pr.houses * card.house), 0);
      if (cost > 0) charge(s, cost, null);
    }
  }
}

function release(p: Player) {
  p.inJail = false;
  p.jailTurns = 0;
}

function roll(s: State) {
  const p = cur(s);
  const d: [number, number] = [rand(s, 6) + 1, rand(s, 6) + 1];
  const double = d[0] === d[1];
  s.dice = d;
  s.card = null;
  log(s, `${p.name}: кубики ${d[0]} + ${d[1]}`);

  if (p.inJail) {
    s.extra = false;
    if (double) {
      release(p);
      return moveTo(s, (p.pos + d[0] + d[1]) % BOARD.length);
    }
    if (++p.jailTurns < 3) return void (s.phase = { t: 'end' });
    // третя невдала спроба: штраф, вихід, хід завершено
    release(p);
    s.phase = { t: 'end' };
    return charge(s, JAIL_FINE, null);
  }

  s.extra = double;
  s.doubles = double ? s.doubles + 1 : 0;
  if (s.doubles === 3) return sendToJail(s, p);
  moveTo(s, (p.pos + d[0] + d[1]) % BOARD.length);
}

function nextTurn(s: State) {
  s.doubles = 0;
  s.extra = false;
  s.card = null;
  do s.turn = (s.turn + 1) % s.players.length;
  while (cur(s).bankrupt);
  s.phase = { t: 'roll' };
}

function endTurn(s: State) {
  const p = cur(s);
  if (s.extra && !p.inJail) {
    s.extra = false;
    s.phase = { t: 'roll' };
    return;
  }
  nextTurn(s);
}

function finishAuction(s: State) {
  if (s.phase.t !== 'auction') return;
  const { cell: i, bid, bidder } = s.phase;
  if (bidder) {
    const w = byId(s, bidder);
    w.cash -= bid;
    s.props[i] = { owner: w.id, houses: 0, mortgaged: false };
    log(s, `${w.name} виграє аукціон: ${cell(i).name} за ${bid}₴`);
  } else log(s, `${cell(i).name}: ставок немає`);
  s.phase = { t: 'end' };
}

function bankrupt(s: State, p: Player, creditor: string | null) {
  const cr = creditor ? byId(s, creditor) : null;
  for (const [k, pr] of Object.entries(s.props)) {
    if (pr.owner !== p.id) continue;
    const i = Number(k);
    if (!cr) {
      delete s.props[i];
      continue;
    }
    const c = cell(i);
    if (c.kind === 'street') p.cash += (pr.houses * c.houseCost) / 2;
    s.props[i] = { owner: cr.id, houses: 0, mortgaged: pr.mortgaged };
  }
  if (cr) {
    cr.cash += p.cash;
    cr.jailCards += p.jailCards;
  }
  p.cash = 0;
  p.jailCards = 0;
  p.bankrupt = true;
  log(s, `${p.name} — банкрут`);
  if (s.trade && (s.trade.from === p.id || s.trade.to === p.id)) s.trade = null;

  const alive = s.players.filter((x) => !x.bankrupt);
  if (alive.length === 1) {
    s.phase = { t: 'over', winner: alive[0]!.id };
    log(s, `${alive[0]!.name} перемагає!`);
    return;
  }
  if (cur(s) === p) nextTurn(s);
  else if (s.phase.t === 'auction' && s.phase.bidder === p.id) s.phase = { ...s.phase, bid: 0, bidder: null };
}

// ---------- угоди ----------

function checkOffer(s: State, who: Player, o: Offer) {
  if (!Number.isInteger(o.cash) || o.cash < 0 || o.cash > who.cash) fail('BAD_TRADE_CASH');
  if (new Set(o.cells).size !== o.cells.length) fail('BAD_TRADE_CELLS');
  for (const i of o.cells) {
    if (s.props[i]?.owner !== who.id) fail('NOT_OWNER');
    if (groupHasHouses(s, i)) fail('HAS_HOUSES');
  }
}

function checkTrade(s: State, t: Trade) {
  const from = byId(s, t.from);
  const to = byId(s, t.to);
  if (from === to || from.bankrupt || to.bankrupt) fail('BAD_TRADE_PARTY');
  checkOffer(s, from, t.give);
  checkOffer(s, to, t.get);
}

function transfer(s: State, from: Player, to: Player, o: Offer) {
  from.cash -= o.cash;
  to.cash += o.cash;
  for (const i of o.cells) s.props[i]!.owner = to.id;
}

// ---------- головна функція ----------

/** by = id гравця, null = системна дія сервера (таймер, обрив). */
export function dispatch(prev: State, by: string | null, a: Action): State {
  if (prev.phase.t === 'over') fail('GAME_OVER');
  const s = structuredClone(prev);
  const p = cur(s);
  const actor = by === null ? null : byId(s, by);
  if (actor?.bankrupt) fail('BANKRUPT');
  const phase = s.phase;
  const need = (ok: boolean, code: string) => ok || fail(code);
  const myTurn = () => need(actor === p, 'NOT_YOUR_TURN');
  const system = () => need(actor === null, 'SYSTEM_ONLY');
  const owned = (i: number) => {
    const pr = s.props[i];
    return pr && actor && pr.owner === actor.id ? pr : fail('NOT_OWNER');
  };

  switch (a.type) {
    case 'roll':
      myTurn();
      need(phase.t === 'roll', 'WRONG_PHASE');
      roll(s);
      break;

    case 'buy': {
      myTurn();
      if (phase.t !== 'buy') return fail('WRONG_PHASE');
      const c = priced(phase.cell);
      need(p.cash >= c.price, 'NO_CASH');
      p.cash -= c.price;
      s.props[phase.cell] = { owner: p.id, houses: 0, mortgaged: false };
      s.phase = { t: 'end' };
      log(s, `${p.name} купує ${c.name} за ${c.price}₴`);
      break;
    }

    case 'decline':
      myTurn();
      if (phase.t !== 'buy') return fail('WRONG_PHASE');
      s.phase = { t: 'auction', cell: phase.cell, bid: 0, bidder: null };
      log(s, `Аукціон: ${cell(phase.cell).name}`);
      break;

    case 'bid':
      if (phase.t !== 'auction') return fail('WRONG_PHASE');
      if (!actor) return fail('PLAYER_ONLY');
      need(Number.isInteger(a.amount) && a.amount >= phase.bid + BID_STEP, 'BID_TOO_LOW');
      need(a.amount <= actor.cash, 'NO_CASH');
      s.phase = { ...phase, bid: a.amount, bidder: actor.id };
      log(s, `${actor.name}: ставка ${a.amount}₴`);
      break;

    case 'build': {
      const pr = owned(a.cell);
      const c = cell(a.cell);
      if (c.kind !== 'street') return fail('NOT_STREET');
      const group = groupCells(a.cell).map((j) => s.props[j]);
      need(group.every((g) => g?.owner === actor!.id && !g.mortgaged), 'NEED_FULL_GROUP');
      need(pr.houses < 5, 'MAX_HOUSES');
      need(pr.houses === Math.min(...group.map((g) => g!.houses)), 'BUILD_EVENLY');
      need(actor!.cash >= c.houseCost, 'NO_CASH');
      actor!.cash -= c.houseCost;
      pr.houses++;
      log(s, `${actor!.name} будує на ${c.name} (${pr.houses === 5 ? 'готель' : `${pr.houses} буд.`})`);
      break;
    }

    case 'sell': {
      const pr = owned(a.cell);
      const c = cell(a.cell);
      if (c.kind !== 'street') return fail('NOT_STREET');
      need(pr.houses > 0, 'NO_HOUSES');
      need(pr.houses === Math.max(...groupCells(a.cell).map((j) => s.props[j]!.houses)), 'SELL_EVENLY');
      pr.houses--;
      actor!.cash += c.houseCost / 2;
      log(s, `${actor!.name} продає будинок на ${c.name}`);
      break;
    }

    case 'mortgage': {
      const pr = owned(a.cell);
      need(!pr.mortgaged, 'ALREADY_MORTGAGED');
      need(!groupHasHouses(s, a.cell), 'HAS_HOUSES');
      const c = priced(a.cell);
      pr.mortgaged = true;
      actor!.cash += c.price / 2;
      log(s, `${actor!.name} закладає ${c.name}`);
      break;
    }

    case 'unmortgage': {
      const pr = owned(a.cell);
      need(pr.mortgaged, 'NOT_MORTGAGED');
      const c = priced(a.cell);
      const cost = Math.ceil((c.price * 55) / 100);
      need(actor!.cash >= cost, 'NO_CASH');
      actor!.cash -= cost;
      pr.mortgaged = false;
      log(s, `${actor!.name} викуповує ${c.name}`);
      break;
    }

    case 'payJail':
      myTurn();
      need(phase.t === 'roll' && p.inJail, 'WRONG_PHASE');
      need(p.cash >= JAIL_FINE, 'NO_CASH');
      p.cash -= JAIL_FINE;
      release(p);
      log(s, `${p.name} платить ${JAIL_FINE}₴ і виходить із СІЗО`);
      break;

    case 'useJailCard':
      myTurn();
      need(phase.t === 'roll' && p.inJail, 'WRONG_PHASE');
      need(p.jailCards > 0, 'NO_CARD');
      p.jailCards--;
      release(p);
      log(s, `${p.name} виходить із СІЗО за карткою`);
      break;

    case 'payDebt':
      myTurn();
      if (phase.t !== 'debt') return fail('WRONG_PHASE');
      need(p.cash >= phase.amount, 'NO_CASH');
      s.phase = { t: 'end' };
      charge(s, phase.amount, phase.creditor);
      break;

    case 'bankrupt':
      myTurn();
      if (phase.t !== 'debt') return fail('WRONG_PHASE');
      bankrupt(s, p, phase.creditor);
      break;

    case 'endTurn':
      myTurn();
      need(phase.t === 'end', 'WRONG_PHASE');
      endTurn(s);
      break;

    case 'propose': {
      if (!actor) return fail('PLAYER_ONLY');
      need(!s.trade, 'TRADE_PENDING');
      const t: Trade = { from: actor.id, to: a.to, give: a.give, get: a.get };
      checkTrade(s, t);
      s.trade = t;
      log(s, `${actor.name} пропонує угоду гравцю ${byId(s, a.to).name}`);
      break;
    }

    case 'acceptTrade': {
      const t = s.trade ?? fail('NO_TRADE');
      need(actor?.id === t.to, 'NOT_YOUR_TRADE');
      checkTrade(s, t);
      const from = byId(s, t.from);
      transfer(s, from, actor!, t.give);
      transfer(s, actor!, from, t.get);
      s.trade = null;
      log(s, `Угода між ${from.name} і ${actor!.name} відбулась`);
      break;
    }

    case 'rejectTrade': {
      const t = s.trade ?? fail('NO_TRADE');
      need(actor?.id === t.to || actor?.id === t.from, 'NOT_YOUR_TRADE');
      s.trade = null;
      log(s, 'Угоду скасовано');
      break;
    }

    case 'timeout':
      system();
      if (phase.t === 'roll') roll(s);
      else if (phase.t === 'buy') s.phase = { t: 'auction', cell: phase.cell, bid: 0, bidder: null };
      else if (phase.t === 'auction') finishAuction(s);
      else if (phase.t === 'debt') bankrupt(s, p, phase.creditor);
      else if (phase.t === 'end') endTurn(s);
      break;

    case 'kick': {
      system();
      const k = byId(s, a.player);
      need(!k.bankrupt, 'BANKRUPT');
      bankrupt(s, k, null);
      break;
    }
  }
  return s;
}
