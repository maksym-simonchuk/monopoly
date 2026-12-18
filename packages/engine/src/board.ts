import type { Cell, Group } from './types.ts';

export const START_CASH = 1500;
export const GO_SALARY = 200;
export const JAIL_CELL = 10;
export const JAIL_FINE = 50;
export const BID_STEP = 10;

const street = (name: string, slug: string, group: Group, price: number, houseCost: number): Cell => {
  const b = Math.round(price * 0.08);
  return { kind: 'street', name, slug, group, price, houseCost, rent: [b, b * 5, b * 15, b * 40, b * 55, b * 70] };
};
const station = (name: string, slug: string): Cell => ({ kind: 'station', name, slug, price: 200 });
const utility = (name: string, slug: string): Cell => ({ kind: 'utility', name, slug, price: 150 });
const chance: Cell = { kind: 'chance', name: 'Шанс', slug: 'chance' };
const community: Cell = { kind: 'community', name: 'Громада', slug: 'community' };

export const BOARD: Cell[] = [
  { kind: 'go', name: 'Старт', slug: 'start' },
  street('Троєщина', 'troieshchyna', 'brown', 60, 50),
  community,
  street('Борщагівка', 'borshchahivka', 'brown', 80, 50),
  { kind: 'tax', name: 'Податок на доходи', slug: 'tax-income', amount: 200 },
  station('Центральний вокзал', 'station-central'),
  street('Виноградар', 'vynohradar', 'lightBlue', 100, 50),
  chance,
  street('Оболонь', 'obolon', 'lightBlue', 110, 50),
  street('Позняки', 'pozniaky', 'lightBlue', 130, 50),
  { kind: 'jail', name: "Лук'янівське СІЗО", slug: 'jail' },
  street('Дарниця', 'darnytsia', 'pink', 150, 100),
  utility('Електромережа', 'utility-power'),
  street("Солом'янка", 'solomianka', 'pink', 150, 100),
  street("Лук'янівка", 'lukianivka', 'pink', 170, 100),
  station('Річковий вокзал', 'station-river'),
  street('Контрактова площа', 'kontraktova', 'orange', 190, 100),
  community,
  street('Сагайдачного', 'sahaidachnoho', 'orange', 190, 100),
  street('Андріївський узвіз', 'andriivskyi', 'orange', 210, 100),
  { kind: 'parking', name: 'Гідропарк', slug: 'hydropark' },
  street('Велика Житомирська', 'zhytomyrska', 'red', 230, 150),
  chance,
  street('Ярославів Вал', 'yaroslaviv-val', 'red', 230, 150),
  street('Золоті ворота', 'zoloti-vorota', 'red', 250, 150),
  station('Жуляни', 'station-zhuliany'),
  street('Володимирська', 'volodymyrska', 'yellow', 270, 150),
  street('Михайлівська площа', 'mykhailivska', 'yellow', 270, 150),
  utility('Водоканал', 'utility-water'),
  street('Софійська площа', 'sofiiska', 'yellow', 290, 150),
  { kind: 'goToJail', name: 'Патруль', slug: 'patrol' },
  street('Липська', 'lypska', 'green', 310, 200),
  street('Шовковична', 'shovkovychna', 'green', 310, 200),
  community,
  street('Інститутська', 'instytutska', 'green', 330, 200),
  station('Бориспіль', 'station-boryspil'),
  chance,
  street('Майдан Незалежності', 'maidan', 'blue', 360, 200),
  { kind: 'tax', name: 'Податок на розкіш', slug: 'tax-luxury', amount: 100 },
  street('Хрещатик', 'khreshchatyk', 'blue', 420, 200),
];
