import type { publicView } from '@kyiv/engine';

export type GameView = ReturnType<typeof publicView>;
export type RoomView = {
  code: string;
  hostId: string;
  seats: { id: string; name: string; online: boolean }[];
  game: GameView | null;
  msLeft: number | null;
};
export type Credit = { slug: string; title: string; author: string; license: string; licenseUrl?: string; source: string };
