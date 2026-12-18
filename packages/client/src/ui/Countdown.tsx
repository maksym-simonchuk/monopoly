import { useEffect, useState } from 'react';

type Props = { msLeft: number | null };

export function Countdown({ msLeft }: Props) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (msLeft === null) return;
    const end = Date.now() + msLeft;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [msLeft]);
  if (msLeft === null) return null;
  return <span className={left <= 10 ? 'timer urgent' : 'timer'}>{left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : `${left} с`}</span>;
}
