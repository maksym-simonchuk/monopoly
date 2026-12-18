export type Group = 'brown' | 'lightBlue' | 'pink' | 'orange' | 'red' | 'yellow' | 'green' | 'blue';

type Named = { name: string; slug: string };
export type Cell =
  | (Named & { kind: 'go' | 'jail' | 'parking' | 'goToJail' | 'chance' | 'community' })
  | (Named & { kind: 'tax'; amount: number })
  | (Named & { kind: 'street'; group: Group; price: number; houseCost: number; rent: number[] })
  | (Named & { kind: 'station'; price: number })
  | (Named & { kind: 'utility'; price: number });

export type Deck = 'chance' | 'community';
export type Card = { text: string } & (
  | { do: 'money'; amount: number }
  | { do: 'moveTo'; cell: number }
  | { do: 'moveBy'; steps: number }
  | { do: 'jail' }
  | { do: 'jailCard' }
  | { do: 'repairs'; house: number; hotel: number }
);

export type Player = {
  id: string;
  name: string;
  cash: number;
  pos: number;
  inJail: boolean;
  jailTurns: number;
  jailCards: number;
  bankrupt: boolean;
};

export type Property = { owner: string; houses: number; mortgaged: boolean };

export type Phase =
  | { t: 'roll' }
  | { t: 'buy'; cell: number }
  | { t: 'auction'; cell: number; bid: number; bidder: string | null }
  | { t: 'debt'; amount: number; creditor: string | null }
  | { t: 'end' }
  | { t: 'over'; winner: string };

export type Offer = { cash: number; cells: number[] };
export type Trade = { from: string; to: string; give: Offer; get: Offer };

export type State = {
  players: Player[];
  turn: number;
  phase: Phase;
  props: Record<number, Property>;
  decks: Record<Deck, number[]>;
  rng: number;
  dice: [number, number] | null;
  doubles: number;
  extra: boolean;
  card: { deck: Deck; text: string } | null;
  trade: Trade | null;
  log: string[];
};

export type Action =
  | { type: 'roll' | 'buy' | 'decline' | 'payJail' | 'useJailCard' | 'payDebt' | 'bankrupt' | 'endTurn' }
  | { type: 'bid'; amount: number }
  | { type: 'build' | 'sell' | 'mortgage' | 'unmortgage'; cell: number }
  | { type: 'propose'; to: string; give: Offer; get: Offer }
  | { type: 'acceptTrade' | 'rejectTrade' }
  | { type: 'timeout' }
  | { type: 'kick'; player: string };
