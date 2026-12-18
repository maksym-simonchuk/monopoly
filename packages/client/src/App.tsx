import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { MAX_PLAYERS, MIN_PLAYERS } from '@kyiv/engine';

export function App() {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const socket = io();
    socket.on('hello', () => setOnline(true));
    socket.on('disconnect', () => setOnline(false));
    return () => void socket.disconnect();
  }, []);

  return (
    <main>
      <h1>Київський магнат</h1>
      <p>
        {MIN_PLAYERS}–{MAX_PLAYERS} гравців · сервер: {online ? 'на зв’язку' : 'немає зв’язку'}
      </p>
    </main>
  );
}
