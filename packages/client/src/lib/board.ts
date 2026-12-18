import { BOARD } from '@kyiv/engine';

/** Індекс клітинки → позиція в сітці 11×11 (1-based для CSS grid). Старт — правий нижній кут. */
export function cellPos(i: number) {
  if (i <= 10) return { row: 11, col: 11 - i };
  if (i <= 20) return { row: 11 - (i - 10), col: 1 };
  if (i <= 30) return { row: 1, col: 1 + (i - 20) };
  return { row: 1 + (i - 30), col: 11 };
}

export const money = (n: number) => `${n.toLocaleString('uk-UA')} ₴`;

export const priceOf = (i: number) => {
  const c = BOARD[i]!;
  return 'price' in c ? c.price : 0;
};
