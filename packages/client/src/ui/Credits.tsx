import { useEffect, useState } from 'react';
import type { Credit } from '../model/types.ts';

export function Credits() {
  const [list, setList] = useState<Credit[]>([]);
  useEffect(() => {
    fetch('/img/credits.json')
      .then((r) => r.json())
      .then(setList, () => setList([]));
  }, []);

  return (
    <main className="home">
      <h1>Автори фото</h1>
      <p className="muted">Фото з Wikimedia Commons, вільні ліцензії. Дякуємо авторам!</p>
      <ul className="credits">
        {list.map((c) => (
          <li key={c.slug}>
            <img src={`/img/${c.slug}.webp`} alt="" loading="lazy" />
            <div>
              <a href={c.source} target="_blank" rel="noreferrer">
                {c.title.replace(/^File:/, '')}
              </a>
              <div className="small">
                {c.author} ·{' '}
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <a href="/">← До гри</a>
    </main>
  );
}
