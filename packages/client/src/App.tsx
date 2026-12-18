import { ERROR_TEXT } from './model/constants.ts';
import { useRoom } from './model/useRoom.ts';
import { Credits } from './ui/Credits.tsx';
import { Game } from './ui/Game.tsx';
import { Home } from './ui/Home.tsx';
import { Waiting } from './ui/Waiting.tsx';

export function App() {
  const r = useRoom();
  if (location.pathname === '/credits') return <Credits />;

  return (
    <>
      {!r.connected && <p className="banner">Немає зв’язку з сервером, перепідключаємось…</p>}
      {!r.room || !r.me ? (
        <Home urlRoom={r.urlRoom} onCreate={r.create} onJoin={r.join} />
      ) : !r.room.game ? (
        <Waiting room={r.room} me={r.me} onStart={r.start} />
      ) : (
        <Game room={r.room} game={r.room.game} me={r.me} act={r.act} onLeave={r.leave} />
      )}
      {r.error && (
        <button className="toast" onClick={r.clearError}>
          {ERROR_TEXT[r.error] ?? r.error}
        </button>
      )}
    </>
  );
}
