// Usage: npx tsx scripts/fetch-images.ts [--list]   (--list prints candidates only)
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'kyiv-board-game/0.1 (open-source hobby project)';
const OUT = 'packages/client/public/img';

// slug -> exact File: titles (pinned) or search query
const PICKS: Record<string, { pin?: string; q?: string }> = {
  troieshchyna: { pin: "File:TroieshchynaSkyline.jpg", q: 'Troieshchyna Kyiv' },
  borshchahivka: { pin: 'File:Sofiivska Borshchahivka pond1.JPG', q: 'Borshchahivka Kyiv' },
  vynohradar: { pin: "File:Виноградарь (Киев).jpg", q: 'Vynohradar Kyiv' },
  obolon: { q: 'Obolon Kyiv' },
  pozniaky: { pin: "File:Западные Позняки.jpg", q: 'Pozniaky Kyiv' },
  darnytsia: { pin: "File:2019-07-22 Darnytsia Bridge, Kyiv.jpg", q: 'Darnytsia Kyiv' },
  solomianka: { q: 'Solomianka Kyiv' },
  lukianivka: { pin: "File:Лук’янівка. Вознесенська церква. 1879 р..jpg", q: 'Lukianivka Kyiv' },
  kontraktova: { pin: "File:Kyiv Kontraktova pl.JPG", q: 'Kontraktova square Kyiv' },
  sahaidachnoho: { q: 'Sahaidachnoho street Kyiv' },
  andriivskyi: { q: 'Andriyivskyy Descent' },
  zhytomyrska: { pin: "File:2019-07-21 6-11 Velyka Zhytomyrska Street, Kiev.jpg", q: 'Velyka Zhytomyrska street Kyiv' },
  'yaroslaviv-val': { pin: 'File:Yaroslaviv Val street, Kyiv.jpg', q: 'Yaroslaviv Val street Kyiv' },
  'zoloti-vorota': { q: 'Golden Gate Kyiv' },
  volodymyrska: { q: 'Volodymyrska street Kyiv' },
  mykhailivska: { q: 'Mykhailivska square Kyiv' },
  sofiiska: { q: 'Sofiyivska square Kyiv' },
  lypska: { q: 'Lypska street Kyiv' },
  shovkovychna: { q: 'Shovkovychna street Kyiv' },
  instytutska: { pin: 'File:Особняк Трепова, Інститутська вулиця, 12.jpg', q: 'Instytutska street Kyiv' },
  maidan: { q: 'Maidan Nezalezhnosti Kyiv' },
  khreshchatyk: { pin: 'File:2017-05-22 Khreshchatyk at night.jpg', q: 'Khreshchatyk street Kyiv' },
  'station-central': { pin: 'File:Kiev railway station.jpg', q: 'Kyiv Pasazhyrskyi railway station' },
  'station-river': { pin: 'File:Kiev River Port 2007.JPG', q: 'Kyiv River Port building' },
  'station-zhuliany': { pin: 'File:Kyiv Zhuliany International Airport.jpg', q: 'Kyiv Zhuliany airport' },
  'station-boryspil': { pin: 'File:Aэропорт "Борисполь" - panoramio.jpg', q: 'Boryspil International Airport terminal' },
  'utility-power': { pin: 'File:ТЕЦ-6 (труба). Київ.jpg', q: 'ТЕЦ Київ' },
  'utility-water': { pin: 'File:Водонапірна вежа ДВРЗ 20191019.jpg', q: 'Kyiv water tower' },
  start: { pin: 'File:Maidan Nezalezhnosti 20190505-3.jpg', q: 'Kyiv Independence Monument Maidan' },
  jail: { pin: 'File:Lukyanivska1.jpg', q: 'Lukianivska prison Kyiv' },
  hydropark: { pin: 'File:Venetian channel, beach and Pechersk. View from the Venetian bridge. Kyiv, Ukraine.jpg', q: 'Hydropark Kyiv' },
  patrol: { pin: 'File:Kyiv patrol police car at Institutska street.jpg', q: 'police car Kyiv' },
};

const okLicense = (l: string) =>
  /^(CC0|Public domain|PD)/i.test(l) || /^CC BY(-SA)? \d(\.\d)?/i.test(l);
const strip = (s = '') => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

async function api(params: Record<string, string>) {
  const u = new URL(API);
  for (const [k, v] of Object.entries({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '800', ...params })) u.searchParams.set(k, v);
  for (let i = 0; i < 8; i++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
    if (r.ok) {
      const j = await r.json().catch(() => ({ error: 1 }));
      if (!j.error) return j;
    } else if (r.status !== 429) throw new Error(`${r.status} ${u}`);
    await new Promise((res) => setTimeout(res, 15000 * (i + 1)));
  }
  throw new Error(`429 ${u}`);
}

type Cand = { title: string; thumb: string; w: number; h: number; author: string; license: string; licenseUrl: string; source: string };

function toCand(p: any): Cand | null {
  const ii = p.imageinfo?.[0];
  if (!ii || !/\.(jpe?g|png|webp)$/i.test(p.title)) return null;
  const m = ii.extmetadata ?? {};
  const license = m.LicenseShortName?.value ?? '';
  if (!okLicense(license) || ii.width < 800) return null;
  return {
    title: p.title, thumb: ii.thumburl ?? ii.url, w: ii.width, h: ii.height,
    author: strip(m.Artist?.value) || 'Unknown', license, licenseUrl: m.LicenseUrl?.value ?? '', source: ii.descriptionurl,
  };
}

async function candidates(pick: { pin?: string; q?: string }): Promise<Cand[]> {
  const j = pick.pin
    ? await api({ titles: pick.pin })
    : await api({ generator: 'search', gsrsearch: pick.q!, gsrnamespace: '6', gsrlimit: '12' });
  const pages = Object.values(j.query?.pages ?? {}) as any[];
  pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.map(toCand).filter((c): c is Cand => !!c);
}

const list = process.argv.includes('--list');
await mkdir(OUT, { recursive: true });
const CREDITS = `${OUT}/credits.json`;
const prev: any[] = await readFile(CREDITS, 'utf8').then(JSON.parse, () => []);
const credits = new Map<string, unknown>(prev.map((c) => [c.slug, c]));
const only = process.argv.filter((a) => PICKS[a]);
for (const [slug, pick] of Object.entries(PICKS)) {
  if (only.length && !only.includes(slug)) continue;
  await new Promise((r) => setTimeout(r, 2000));
  const cs = await candidates(pick);
  if (list) { console.log(`\n## ${slug}`); cs.forEach((c) => console.log(`  ${c.title} [${c.license}] ${c.w}x${c.h}`)); continue; }
  const c = cs[0];
  if (!c) { console.log(`MISSING ${slug}`); continue; }
  let res: Response;
  for (let i = 0; ; i++) {
    res = await fetch(c.thumb, { headers: { 'User-Agent': UA } });
    if (res.ok || i > 5) break;
    await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
  }
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).resize({ width: 400 }).webp({ quality: 75 }).toFile(`${OUT}/${slug}.webp`);
  credits.set(slug, { slug, title: c.title, author: c.author, license: c.license, licenseUrl: c.licenseUrl, source: c.source });
  await writeFile(CREDITS, JSON.stringify([...credits.values()], null, 2) + '\n');
  console.log(`ok ${slug} <- ${c.title}`);
}
