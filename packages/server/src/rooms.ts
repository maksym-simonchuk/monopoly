import { randomInt, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import { createGame, dispatch, GameError, MAX_PLAYERS, MIN_PLAYERS, publicView, type Action, type State } from '@kyiv/engine';

export type Timings = { turnMs: number; auctionMs: number; reconnectMs: number; emptyRoomMs: number };
export const DEFAULT_TIMINGS: Timings = { turnMs: 300_000, auctionMs: 10_000, reconnectMs: 120_000, emptyRoomMs: 600_000 };

type Seat = { id: string; token: string; name: string; socket: string | null; dropTimer?: NodeJS.Timeout };
type Room = {
  code: string;
  hostId: string;
  seats: Seat[];
  game: State | null;
  deadline: number | null;
  turnTimer?: NodeJS.Timeout;
  emptyTimer?: NodeJS.Timeout;
};

type Ack = (res: { ok: true; code: string; id: string; token: string } | { ok: false; error: string }) => void;

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
const cleanName = (n: unknown) => (typeof n === 'string' ? n.trim().slice(0, 20) : '');

export function attachRooms(io: Server, t: Timings = DEFAULT_TIMINGS) {
  const rooms = new Map<string, Room>();

  const broadcast = (r: Room) =>
    io.to(r.code).emit('room:state', {
      code: r.code,
      hostId: r.hostId,
      seats: r.seats.map((s) => ({ id: s.id, name: s.name, online: s.socket !== null })),
      game: r.game && publicView(r.game),
      msLeft: r.deadline && r.deadline - Date.now(),
    });

  const apply = (r: Room, by: string | null, a: Action) => {
    r.game = dispatch(r.game!, by, a);
    armTurnTimer(r);
    broadcast(r);
  };

  function armTurnTimer(r: Room) {
    clearTimeout(r.turnTimer);
    if (!r.game || r.game.phase.t === 'over') return void (r.deadline = null);
    const ms = r.game.phase.t === 'auction' ? t.auctionMs : t.turnMs;
    r.deadline = Date.now() + ms;
    r.turnTimer = setTimeout(() => apply(r, null, { type: 'timeout' }), ms);
  }

  function seatOf(socket: Socket) {
    const { code, id } = socket.data as { code?: string; id?: string };
    const r = code ? rooms.get(code) : undefined;
    const seat = r?.seats.find((s) => s.id === id);
    return r && seat ? { r, seat } : null;
  }

  function sit(socket: Socket, r: Room, seat: Seat, ack: Ack) {
    clearTimeout(seat.dropTimer);
    clearTimeout(r.emptyTimer);
    seat.socket = socket.id;
    socket.data = { code: r.code, id: seat.id };
    socket.join(r.code);
    ack({ ok: true, code: r.code, id: seat.id, token: seat.token });
    broadcast(r);
  }

  function drop(r: Room, seat: Seat) {
    if (!r.game) {
      r.seats = r.seats.filter((s) => s !== seat);
      if (r.hostId === seat.id && r.seats[0]) r.hostId = r.seats[0].id;
      return broadcast(r);
    }
    const p = r.game.players.find((p) => p.id === seat.id);
    if (p && !p.bankrupt && r.game.phase.t !== 'over') apply(r, null, { type: 'kick', player: seat.id });
  }

  io.on('connection', (socket) => {
    socket.on('room:create', ({ name } = {}, ack: Ack) => {
      if (!cleanName(name)) return ack({ ok: false, error: 'NAME_REQUIRED' });
      let code = newCode();
      while (rooms.has(code)) code = newCode();
      const seat: Seat = { id: randomUUID().slice(0, 8), token: randomUUID(), name: cleanName(name), socket: null };
      const r: Room = { code, hostId: seat.id, seats: [seat], game: null, deadline: null };
      rooms.set(code, r);
      sit(socket, r, seat, ack);
    });

    socket.on('room:join', ({ code, name, token } = {}, ack: Ack) => {
      const r = rooms.get(String(code).toUpperCase());
      if (!r) return ack({ ok: false, error: 'NO_ROOM' });
      const back = r.seats.find((s) => s.token === token);
      if (back) return sit(socket, r, back, ack);
      if (r.game) return ack({ ok: false, error: 'GAME_STARTED' });
      if (r.seats.length >= MAX_PLAYERS) return ack({ ok: false, error: 'ROOM_FULL' });
      if (!cleanName(name)) return ack({ ok: false, error: 'NAME_REQUIRED' });
      const seat: Seat = { id: randomUUID().slice(0, 8), token: randomUUID(), name: cleanName(name), socket: null };
      r.seats.push(seat);
      sit(socket, r, seat, ack);
    });

    socket.on('game:start', () => {
      const at = seatOf(socket);
      if (!at || at.r.game) return;
      if (at.r.hostId !== at.seat.id) return void socket.emit('game:error', { code: 'HOST_ONLY' });
      if (at.r.seats.length < MIN_PLAYERS) return void socket.emit('game:error', { code: 'BAD_PLAYER_COUNT' });
      at.r.game = createGame(
        at.r.seats.map(({ id, name }) => ({ id, name })),
        randomInt(2 ** 31),
      );
      armTurnTimer(at.r);
      broadcast(at.r);
    });

    socket.on('game:action', (a: Action) => {
      const at = seatOf(socket);
      if (!at?.r.game) return void socket.emit('game:error', { code: 'NO_GAME' });
      try {
        apply(at.r, at.seat.id, a);
      } catch (e) {
        socket.emit('game:error', { code: e instanceof GameError ? e.message : 'BAD_REQUEST' });
      }
    });

    socket.on('disconnect', () => {
      const at = seatOf(socket);
      if (!at || at.seat.socket !== socket.id) return;
      const { r, seat } = at;
      seat.socket = null;
      broadcast(r);
      seat.dropTimer = setTimeout(() => drop(r, seat), t.reconnectMs);
      if (r.seats.every((s) => s.socket === null)) {
        r.emptyTimer = setTimeout(() => {
          clearTimeout(r.turnTimer);
          r.seats.forEach((s) => clearTimeout(s.dropTimer));
          rooms.delete(r.code);
        }, t.emptyRoomMs);
      }
    });
  });

  return rooms;
}
