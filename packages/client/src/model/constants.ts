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

/** SVG-контури (viewBox 24) для клітинок без фото або поки фото вантажиться. Ключ — slug, потім kind. */
export const CELL_ICON: Record<string, string> = {
  start: 'M20 12H5M11 5l-7 7 7 7',
  jail: 'M4 3h16v18H4zM9 3v18M15 3v18M4 12h16',
  hydropark: 'M12 22v-5M12 2l7 9h-4l5 6H4l5-6H5z',
  patrol: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5zM9 12l2 2 4-4',
  chance: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  community:
    'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z',
  tax: 'M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM6 12h.01M18 12h.01',
  'station-central': 'M6 3h12a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 10h16M8 14h.01M16 14h.01M8 17l-2 4M16 17l2 4',
  'station-river': 'M2 20c2 1.5 4 1.5 5 0 1.5 1.5 3.5 1.5 5 0 1.5 1.5 3.5 1.5 5 0 1 1.5 3 1.5 5 0M4 17l-1-5h18l-1 5M6 12V8h12v4M12 3v5',
  'station-zhuliany': 'M2 16l20-6-2-3-7 2-5-6H5l3 7-4 1-2-2H1l1 4zM3 21h18',
  'station-boryspil': 'M2 16l20-6-2-3-7 2-5-6H5l3 7-4 1-2-2H1l1 4zM3 21h18',
  'utility-power': 'M13 2L3 14h9l-1 8 10-12h-9z',
  'utility-water': 'M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z',
};
