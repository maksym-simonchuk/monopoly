import { expect, test } from 'vitest';
import { MAX_PLAYERS, MIN_PLAYERS } from './index.ts';

test('room size is 2–5', () => {
  expect([MIN_PLAYERS, MAX_PLAYERS]).toEqual([2, 5]);
});
