import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { io as connect, type Socket } from 'socket.io-client';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { attachRooms } from './rooms.ts';

let url = '';
let io: Server;
const clients: Socket[] = [];

beforeEach(async () => {
  const http = createServer();
  io = new Server(http);
  attachRooms(io, { turnMs: 300, auctionMs: 100, reconnectMs: 200, emptyRoomMs: 1000 });
  await new Promise<void>((ok) => http.listen(0, ok));
  url = `http://localhost:${(http.address() as AddressInfo).port}`;
});
afterEach(() => {
  clients.splice(0).forEach((c) => c.disconnect());
  io.close();
});

const client = () => {
  const c = connect(url, { transports: ['websocket'] });
  clients.push(c);
  return c;
};
type Res = { ok: boolean; code?: string; id?: string; token?: string; error?: string };
const call = (c: Socket, ev: string, data: object) => new Promise<Res>((ok) => c.emit(ev, data, ok));
const next = <T = any>(c: Socket, ev: string, pred: (x: T) => boolean = () => true) =>
  new Promise<T>((ok) => {
    const h = (x: T) => pred(x) && (c.off(ev, h), ok(x));
    c.on(ev, h);
  });

async function lobby(n: number) {
  const host = client();
  const made = await call(host, 'room:create', { name: 'Хост' });
  const others = [];
  for (let i = 1; i < n; i++) {
    const c = client();
    others.push({ c, res: await call(c, 'room:join', { code: made.code, name: `Гравець ${i}` }) });
  }
  return { host, made, others };
}

test('двоє бачать одну гру, хід одного приходить іншому', async () => {
  const { host, others } = await lobby(2);
  const started = next(others[0]!.c, 'room:state', (s) => s.game);
  host.emit('game:start');
  const s = await started;
  expect(s.game.players).toHaveLength(2);
  expect(s.game).not.toHaveProperty('decks');
  expect(JSON.stringify(s)).not.toContain(others[0]!.res.token);

  const rolled = next(others[0]!.c, 'room:state', (x) => x.game.dice);
  host.emit('game:action', { type: 'roll' });
  expect((await rolled).game.dice).toHaveLength(2);
});

test('шостий гравець → ROOM_FULL; старт з одним → помилка', async () => {
  const { made, host } = await lobby(1);
  const err = next(host, 'game:error');
  host.emit('game:start');
  expect((await err).code).toBe('BAD_PLAYER_COUNT');
  for (let i = 0; i < 4; i++) await call(client(), 'room:join', { code: made.code, name: `p${i}` });
  expect(await call(client(), 'room:join', { code: made.code, name: 'зайвий' })).toMatchObject({ error: 'ROOM_FULL' });
});

test('хід поза чергою → game:error', async () => {
  const { host, others } = await lobby(2);
  host.emit('game:start');
  await next(others[0]!.c, 'room:state', (s) => s.game);
  const err = next(others[0]!.c, 'game:error');
  others[0]!.c.emit('game:action', { type: 'roll' });
  expect((await err).code).toBe('NOT_YOUR_TURN');
  const bad = next(host, 'game:error');
  host.emit('game:action', { type: 'propose', to: others[0]!.res.id, give: null });
  expect((await bad).code).toBe('BAD_REQUEST');
});

test('перепідключення за токеном повертає на те саме місце', async () => {
  const { host, others, made } = await lobby(2);
  host.emit('game:start');
  await next(others[0]!.c, 'room:state', (s) => s.game);
  others[0]!.c.disconnect();
  const back = await call(client(), 'room:join', { code: made.code, token: others[0]!.res.token });
  expect(back).toMatchObject({ ok: true, id: others[0]!.res.id });
});

test('таймер ходить сам, обрив довше за reconnectMs → банкрутство й перемога іншого', async () => {
  const { host, others } = await lobby(2);
  host.emit('game:start');
  await next(host, 'room:state', (s) => s.game?.dice);
  others[0]!.c.disconnect();
  const over = await next(host, 'room:state', (s) => s.game?.phase.t === 'over');
  expect(over.game.phase.winner).toBe(over.hostId);
});
