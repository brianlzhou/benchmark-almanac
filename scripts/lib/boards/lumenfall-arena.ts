// Lumenfall has independent model pools. No category supplies a score for the entire arena.
// https://lumenfall.ai/terms §5 limits request volume and prohibits bypassing rate limits.
// robots.txt excludes /app. Read each public ranking once, sequentially, without retries.
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { tables, text } from '../html.ts';
import { fetchText } from '../util.ts';

const site = 'https://lumenfall.ai/arena/';
export const categories = {
  'image-editing': ['Image Editing', 43], 'image-to-video': ['Image-to-Video', 3],
  'image-upscaling': ['Image Upscaling', 8], 'text-to-image': ['Text-to-Image', 70],
  'text-to-vector': ['Text-to-Vector', 5], 'text-to-video': ['Text-to-Video', 7],
} as const;
type Category = keyof typeof categories;
type Entry = {
  name: string; score: number; org?: string; rank?: number; win?: number; battles?: number;
  usd?: number; cents?: number; seconds?: number; cost?: number | null; speed?: number | null;
};
function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Lumenfall Arena changed ' + why);
}
function one(s: string, re: RegExp, why: string) {
  const found = [...s.matchAll(re)];
  check(found.length === 1, why);
  return text(found[0][1]);
}
function attribute(tag: string, name: string) {
  return one(tag, new RegExp('\\sdata-' + name + '-value="([^"]*)"', 'g'), name);
}
function array(tag: string, field: string) {
  const points: unknown = JSON.parse(attribute(tag, field));
  check(Array.isArray(points) && points.length && points.every(x => x && typeof x === 'object' && !Array.isArray(x)), field);
  return points as Record<string, unknown>[];
}
function number(s: string, pattern: RegExp) {
  const m = s.match(pattern);
  check(m && Number.isFinite(Number(m[1])), 'price, rank, rating or speed');
  return Number(m[1]);
}
const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });

export function lumenfallTable(key: Category, html: string, retrieved: string): MeasureTable {
  const [title, minimum] = categories[key];
  const page = html.replace(/<(script|style|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  check(one(page, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g, 'title') === title + ' leaderboard', key + ' scope');
  const active = [...page.matchAll(/<a\b[^>]*arena-nav__cat--active[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  check(active.length === 1 && active[0][1] === '/arena/' + key && text(active[0][2]) === 'All', 'category filter');
  const meta = one(page, /<span class="lb-meta">([^<]+)<\/span>/g, 'metadata');
  const summary = meta.match(/^(\d+) models ranked · Last update: ([A-Z][a-z]+ \d{1,2}, \d{4} \d{1,2}:\d\d [AP]M)$/);
  check(summary && Number(summary[1]) >= minimum && Number.isFinite(Date.parse(summary[2])), 'published total or update');
  const total = Number(summary[1]);
  const rows = new Map<string, Entry>();
  const names = new Set<string>();
  const groups = tables(page);
  check(groups.length === (total > 10 ? 2 : 1) && groups[0]?.[0]?.map(c => c.text).join('|') === '#|Model|Price|¢/img|Speed|Elo|' &&
    groups[0].length === Math.min(total, 10) + 1 && page.includes("fastest provider's average generation time over 30 days") &&
    page.includes('Starting cost per image from the cheapest provider.'), key + ' columns');
  const shown = groups[0].slice(1).concat(groups[1] ?? []);
  check(shown.length === Math.min(total, 30), key + ' displayed rows');
  let last = Infinity;
  for (const [i, r] of shown.entries()) {
    check(r.length === 7 && r[0].text === String(i + 1) && !r[6].text, 'rank or row width');
    const slug = one(r[1].html, /href="\/arena\/models\/([a-z0-9._-]+)"/g, 'model URL');
    const name = one(r[1].html, /<span class="lb-model-name">([\s\S]*?)<\/span>/g, 'model');
    const org = one(r[1].html, /<span class="lb-model-org">([\s\S]*?)<\/span>/g, 'organization');
    const score = number(r[5].text, /^(\d+)$/);
    check(name && org && !rows.has(slug) && !names.has(name) && Number.isSafeInteger(score) && score <= last, 'identity or order');
    const row: Entry = { name, org, score, rank: i + 1 };
    if (r[2].text === '—') {
      check(r[3].text === '—' && !r[2].html.includes('title='), 'missing price');
    } else {
      check(/^\${1,4}$/.test(r[2].text), 'price tier');
      row.usd = number(r[2].html, /title="\$(\d+\.\d{4})\/img"/);
      row.cents = number(r[3].text, /^(\d+(?:\.\d+)?) ¢$/);
      check(Math.abs(row.usd * 100 - row.cents) <= 0.056, 'displayed price');
    }
    if (r[4].text !== '—') row.seconds = number(r[4].html, /title="(\d+(?:\.\d+)?)s avg"/);
    else check(!r[4].html.includes('title='), 'missing time');
    rows.set(slug, row);
    names.add(name);
    last = score;
  }
  const barTags = [...page.matchAll(/<div\b[^>]*data-bar-chart-data-value="[^"]+"[^>]*>/g)];
  check(barTags.length === 1 && attribute(barTags[0][0], 'bar-chart-mode') === 'elo', 'bar chart');
  const bars = array(barTags[0][0], 'bar-chart-data');
  check(bars.length === Math.min(21, total), 'win rate coverage');
  for (const [i, p] of bars.entries()) {
    const r = rows.get(String(p.slug));
    check(r && r.rank === i + 1 && r.name === p.name && r.org === p.creator_org && p.url === '/arena/models/' + p.slug &&
      r.score === p.elo && typeof p.win_rate === 'number' && Number.isInteger(p.win_rate) && p.win_rate >= 0 && p.win_rate <= 100 &&
      typeof p.battles === 'number' && Number.isSafeInteger(p.battles) && p.battles >= 4, 'bar results');
    r.win = p.win_rate;
    r.battles = p.battles;
  }
  // Quality-versus-cost and speed plots can each omit a different subset of models.
  const axes = new Set<string>();
  for (const [tag] of page.matchAll(/<div\b[^>]*data-scatter-chart-points-value="[^"]+"[^>]*>/g)) {
    const get = (field: string) => attribute(tag, 'scatter-chart-' + field);
    const axis = get('x-key');
    check((axis === 'cost' || axis === 'speed_ms') && !axes.has(axis) && get('y-key') === 'score' && get('y-label') === 'Elo' &&
      get('x-label') === (axis === 'cost' ? 'Cost ($/image)' : 'Avg Speed') &&
      get('chart-title') === 'Best ' + title + ' Models by ' + (axis === 'cost' ? 'Price' : 'Speed'), 'plot scope or units');
    axes.add(axis);
    const slugs = new Set<string>();
    for (const p of array(tag, 'scatter-chart-points')) {
      const { name, slug, score, cost, speed_ms: speed } = p;
      check(typeof slug === 'string' && /^[a-z0-9._-]+$/.test(slug) && !slugs.has(slug) &&
        typeof name === 'string' && name.trim() && name === name.trim() && typeof score === 'number' && Number.isSafeInteger(score) &&
        (cost === null || (typeof cost === 'number' && Number.isFinite(cost) && cost >= 0)) &&
        (speed === null || (typeof speed === 'number' && Number.isSafeInteger(speed) && speed > 0)) &&
        p[axis] !== null, 'plot point');
      slugs.add(slug);
      const known = rows.get(slug);
      check(known ? known.name === name && known.score === score &&
        (known.cost === undefined || (known.cost === cost && known.speed === speed)) :
        !names.has(name) && score <= last, 'conflicting results');
      rows.set(slug, { ...known, name, score, cost, speed });
      names.add(name);
    }
  }
  check(axes.has('cost') && rows.size === total && (axes.has('speed_ms') || ['image-to-video', 'text-to-vector'].includes(key)),
    key + ' full published coverage');
  return {
    key, title: title + ' leaderboard', source: site + key, retrieved,
    locator: 'All categories, ' + meta + '. The table shows ' + shown.length + ' ranks. The charts supply additional results.',
    condition: 'Lumenfall reports 1,000 + 10 × (μ − 3σ) as Elo. TrueSkill estimates each model’s mean skill μ and its standard deviation σ.',
    note: 'Compare ratings only within this ranking. Blank cells lack published values. Table and chart times differ. The site labels prices per image even on video pages.',
    columns: [
      { name: 'Rating', definition: 'Conservative rating shown in the Elo column.', unit: 'rating', better: 'higher', kind: 'score' },
      stat('Rank', 'Position printed in the table. The charts give no additional ranks.', 'count'),
      stat('Win rate', 'Win rate in the bar chart.', '%'),
      stat('Battles', 'Published comparison count in the bar chart.', 'count'),
      stat('Table price', 'Starting price per image from the table tooltip.', 'USD'),
      stat('Displayed cents', 'Rounded price per image in the table.', 'cents'),
      stat('Table time', 'Fastest provider’s average generation time over 30 days.', 'seconds'),
      stat('Chart price', 'Price per image in the comparison chart.', 'USD'),
      stat('Chart time', 'Average time in the comparison chart.', 'ms'),
    ],
    rows: [...rows.values()].sort((a, b) => b.score - a.score).map(r => ({
      label: r.name, ...(r.org ? { setting: r.org } : {}),
      values: [r.score, r.rank ?? null, r.win ?? null, r.battles ?? null, r.usd ?? null, r.cents ?? null,
        r.seconds ?? null, r.cost ?? null, r.speed ?? null],
    })),
  };
}

export async function lumenfallTables(retrieved: string) {
  const read = (key: string) => fetchText(site + key, { redirect: 'error' }, 1);
  const method = text(await read('methodology')).replaceAll('&times;', '×').replaceAll('&mu;', 'μ')
    .replaceAll('&minus;', '−').replaceAll('&sigma;', 'σ');
  check(method.includes('TrueSkill') && method.includes('Elo = 1000 + 10 × ( μ − 3σ )') &&
    method.includes('Minimum matchups 4'), 'methodology');
  const out: MeasureTable[] = [];
  for (const key of Object.keys(categories) as Category[]) out.push(lumenfallTable(key, await read(key), retrieved));
  return out;
}
