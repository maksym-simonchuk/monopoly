import type { Group } from '@kyiv/engine';

export const GROUP_COLOR: Record<Group, string> = {
  brown: '#8d5b3c',
  lightBlue: '#4fb3e0',
  pink: '#d94f8a',
  orange: '#ef8a24',
  red: '#d7263d',
  yellow: '#f2c14e',
  green: '#2e9e5b',
  blue: '#1f4e9e',
};

export const PLAYER_COLORS = ['#e63946', '#1d7bd8', '#2a9d5c', '#f4a100', '#8e44ad'];

/** Клітинки без фото: малюємо іконку-напис. */
export const NO_PHOTO = new Set(['chance', 'community', 'tax-income', 'tax-luxury']);

export const ERROR_TEXT: Record<string, string> = {
  NAME_REQUIRED: 'Введи ім’я',
  NO_ROOM: 'Кімнати з таким кодом немає',
  GAME_STARTED: 'Гра вже почалась',
  ROOM_FULL: 'У кімнаті вже 5 гравців',
  HOST_ONLY: 'Почати гру може лише той, хто створив кімнату',
  BAD_PLAYER_COUNT: 'Потрібно від 2 до 5 гравців',
  NOT_YOUR_TURN: 'Зараз не твій хід',
  WRONG_PHASE: 'Зараз так не можна',
  NO_CASH: 'Не вистачає грошей',
  BID_TOO_LOW: 'Ставка має бути вищою',
  NEED_FULL_GROUP: 'Потрібна вся кольорова група без застав',
  BUILD_EVENLY: 'Будуй рівномірно по групі',
  SELL_EVENLY: 'Продавай рівномірно по групі',
  MAX_HOUSES: 'Тут уже готель',
  HAS_HOUSES: 'Спершу продай будинки в цій групі',
  TRADE_PENDING: 'Уже є відкрита угода',
  NOT_OWNER: 'Це не твоя клітинка',
  BAD_TRADE_CASH: 'Неправильна сума в угоді',
};
