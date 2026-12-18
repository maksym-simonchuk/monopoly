import { useState, type FormEvent } from 'react';

type Props = { urlRoom: string | null; onCreate: (name: string) => void; onJoin: (code: string, name: string) => void };

export function Home({ urlRoom, onCreate, onJoin }: Props) {
  const [name, setName] = useState(() => localStorage.getItem('kyiv:name') ?? '');
  const [code, setCode] = useState(urlRoom ?? '');

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    localStorage.setItem('kyiv:name', name.trim());
    const joining = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'join';
    if (joining) onJoin(code, name);
    else onCreate(name);
  };

  return (
    <main className="home">
      <h1>Київський магнат</h1>
      <p className="muted">Купуй Поділ, будуй на Хрещатику, торгуйся з друзями. 2–5 гравців онлайн.</p>
      <form onSubmit={submit} className="card stack">
        <label>
          Твоє ім’я
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required autoFocus />
        </label>
        {urlRoom ? (
          <button value="join">Приєднатись до кімнати {urlRoom}</button>
        ) : (
          <>
            <button value="create">Створити кімнату</button>
            <div className="or">або</div>
            <label>
              Код кімнати
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={5}
                autoCapitalize="characters"
              />
            </label>
            <button value="join" className="secondary" disabled={code.length !== 5}>
              Приєднатись
            </button>
          </>
        )}
      </form>
      <a href="/credits" className="muted small">
        Автори фото
      </a>
    </main>
  );
}
