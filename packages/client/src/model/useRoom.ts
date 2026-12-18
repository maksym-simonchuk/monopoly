import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import type { Action } from '@kyiv/engine';
import type { RoomView } from './types.ts';

const socket = io();
type JoinRes = { ok: true; code: string; id: string; token: string } | { ok: false; error: string };

const roomFromUrl = () => new URLSearchParams(location.search).get('room')?.toUpperCase() ?? null;
const tokenKey = (code: string) => `kyiv:token:${code}`;

export function useRoom() {
  const [room, setRoom] = useState<RoomView | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState(socket.connected);

  const onJoined = (res: JoinRes) => {
    if (!res.ok) return setError(res.error);
    localStorage.setItem(tokenKey(res.code), res.token);
    history.replaceState(null, '', `?room=${res.code}`);
    setMe(res.id);
  };

  useEffect(() => {
    const rejoin = () => {
      setConnected(true);
      const code = roomFromUrl();
      const token = code && localStorage.getItem(tokenKey(code));
      if (token) socket.emit('room:join', { code, token }, onJoined);
    };
    if (socket.connected) rejoin();
    socket.on('connect', rejoin);
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:state', setRoom);
    socket.on('game:error', (e: { code: string }) => setError(e.code));
    return () => void socket.removeAllListeners();
  }, []);

  return {
    room,
    me,
    error,
    connected,
    clearError: () => setError(null),
    create: (name: string) => socket.emit('room:create', { name }, onJoined),
    join: (code: string, name: string) => socket.emit('room:join', { code, name }, onJoined),
    start: () => socket.emit('game:start'),
    act: (a: Action) => socket.emit('game:action', a),
    leave: () => {
      history.replaceState(null, '', '/');
      location.reload();
    },
    urlRoom: roomFromUrl(),
  };
}
