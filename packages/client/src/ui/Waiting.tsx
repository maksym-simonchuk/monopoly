import { MAX_PLAYERS, MIN_PLAYERS } from '@kyiv/engine';
import { PLAYER_COLORS } from '../model/constants.ts';
import type { RoomView } from '../model/types.ts';

type Props = { room: RoomView; me: string; onStart: () => void };

export function Waiting({ room, me, onStart }: Props) {
  const link = `${location.origin}/?room=${room.code}`;
  const share = () =>
    navigator.share ? navigator.share({ title: 'Київський магнат', url: link }) : navigator.clipboard.writeText(link);
  const isHost = room.hostId === me;

  return (
    <main className="home">
      <h1>Кімната {room.code}</h1>
      <div className="card stack">
        <button className="secondary" onClick={share}>
          Поділитись посиланням
        </button>
        <ul className="seats">
          {room.seats.map((s, i) => (
            <li key={s.id}>
              <span className="dot" style={{ background: PLAYER_COLORS[i] }} />
              {s.name}
              {s.id === room.hostId && <span className="muted small"> · створив кімнату</span>}
              {!s.online && <span className="muted small"> · офлайн</span>}
            </li>
          ))}
        </ul>
        <p className="muted small">
          {room.seats.length} з {MAX_PLAYERS} гравців
        </p>
        {isHost ? (
          <button onClick={onStart} disabled={room.seats.length < MIN_PLAYERS}>
            {room.seats.length < MIN_PLAYERS ? 'Чекаємо ще гравця…' : 'Почати гру'}
          </button>
        ) : (
          <p>Чекаємо, поки хост почне гру…</p>
        )}
      </div>
    </main>
  );
}
