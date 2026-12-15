import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://livemathbench.github.io/leaderboard.html';
const groups = new Map([
  ['Middle School', 'middle'],
  ['High School', 'high'],
  ['College', 'college'],
  ['High School Olympics', 'olympiads'],
  ['Others', 'others'],
]);
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const boundaries = [Date.UTC(2024, 0, 1), ...months.map((_, i) => Date.UTC(2024, i + 1, 0))];

function requireAoPS(test: unknown, why: string): asserts test {
  if (!test) throw new Error('LiveAoPSBench: ' + why);
}

export function aopsBundleUrl(html: string): string {
  // Only accept a single versioned main bundle from this GitHub Pages site.
  const files = Array.from(
    html
      .replace(/<!--[\s\S]*?-->/g, '')
      .matchAll(/<script\b[^>]*?\s+src=["']((?:\.\/|\/)?static\/js\/main\.[a-f0-9]+\.js)["']/gi),
  );
  requireAoPS(files.length === 1, 'main bundle missing or ambiguous');
  return new URL(files[0][1], url).href;
}

interface Performance {
  question_id: string;
  model: string;
  platform: string;
  date: number;
  difficulty: string;
  'pass@1': number;
}
type Point = {
  date: number;
  metadata: string;
  value: number;
  group: string;
  month: number;
};
export function aopsRows(bundle: string): LeaderboardRow[] {
  // Read the app's unescaped JSON literal. Never evaluate downloaded JavaScript.
  const marker = 'JSON.parse(\'{"performances":[';
  const at = bundle.indexOf(marker);
  requireAoPS(at >= 0 && bundle.indexOf(marker, at + 1) < 0, 'missing or duplicate performance payload');
  const start = at + "JSON.parse('".length;
  const end = bundle.indexOf("')", start);
  requireAoPS(end > start, 'truncated performance payload');
  const data = JSON.parse(bundle.slice(start, end)) as {
    performances: Performance[];
    models: { model_name: string; model_repr: string; release_date: number }[];
    date_marks: number[];
  };
  requireAoPS(
    Array.isArray(data?.models) && data.models.length && Array.isArray(data.performances) && data.performances.length,
    'empty results',
  );
  requireAoPS(
    Array.isArray(data.date_marks) &&
      data.date_marks.length === boundaries.length &&
      boundaries.every((b, i) => b === data.date_marks[i]),
    'changed year or date intervals',
  );
  const results = new Map<string, Map<string, Point>>();
  for (const item of data.models) {
    const name = item?.model_repr;
    // Each model has the same placeholder release date. The UI uses its presence
    // for visibility. Never use it as a model snapshot or evaluation date.
    requireAoPS(
      typeof name === 'string' &&
        name.trim() === name &&
        name.length &&
        name === item.model_name &&
        Number.isSafeInteger(item.release_date) &&
        item.release_date > 0 &&
        !results.has(name),
      'invalid or duplicate model',
    );
    results.set(name, new Map());
  }
  for (const p of data.performances) {
    const seen = results.get(p?.model);
    const group = groups.get(p?.difficulty);
    requireAoPS(seen && group && p.platform === 'AOPS24', 'unknown model, level or edition');
    const id = p.question_id;
    requireAoPS(
      typeof id === 'string' && /^(?:0|[1-9]\d*)$/.test(id) && !seen.has(id),
      'invalid or duplicate question',
    );
    requireAoPS(
      Number.isSafeInteger(p.date) && p.date >= boundaries[0] && p.date <= boundaries[12],
      'invalid question date',
    );
    const month = new Date(p.date).getUTCMonth();
    const value = p['pass@1'];
    requireAoPS(value === 0 || value === 100, 'expected binary pass@1 on a percentage scale');
    seen.set(id, {
      date: p.date,
      metadata: String(p.date) + '/' + group,
      value,
      group,
      month,
    });
  }
  const first = Array.from(results.values())[0];
  requireAoPS(first.size, 'empty first model');
  return Array.from(results, ([model, points]) => {
    requireAoPS(points.size === first.size, 'incomplete model');
    const levels = new Map<string, number[]>();
    for (const key of groups.values()) levels.set(key, []);
    const monthly = months.map(() => [] as number[]);
    const all: number[] = [],
      defaultView: number[] = [];
    for (const [id, p] of points) {
      requireAoPS(first.get(id)?.metadata === p.metadata, 'mismatched question, date or level');
      all.push(p.value);
      levels.get(p.group)!.push(p.value);
      monthly[p.month].push(p.value);
      if (p.date >= boundaries[4]) defaultView.push(p.value);
    }
    // Match the site's mean pass@1 and one-decimal rounding. Its initial
    // date slider is April 30 to December 31. Questions use month-start dates.
    function average(values: number[]) {
      requireAoPS(values.length, 'missing month or level');
      return Number((values.reduce((a, b) => a + b, 0) / values.length).toFixed(1));
    }
    const metrics: Record<string, number> = {
      questions: all.length,
      defaultView: average(defaultView),
    };
    for (const [key, values] of levels) metrics[key] = average(values);
    monthly.forEach((scores, i) => {
      metrics[months[i]] = average(scores);
    });
    return { model, score: average(all), setting: '2024 · Full year', metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'liveaopsbench',
  url,
  feed: url,
  terms:
    'The authors publish per-question outcomes in the public GitHub Pages leaderboard bundle. The importer returns only aggregate pass rates and question counts.',
  headline:
    'Pass@1 is the percentage of all 2024 questions solved on the first attempt. The site initially shows May through December. A separate column gives that rate. The earlier paper covers a different release ending in August.',
  parts: {
    middle: 'Middle school',
    high: 'High school',
    college: 'College',
    olympiads: 'High school olympiads',
    others: 'Others',
    ...Object.fromEntries(months.map((month) => [month, { name: month + ' 2024', group: 'Month' }])),
  },
  stats: {
    questions: { name: 'Questions', unit: 'count' },
    defaultView: { name: 'May to December 2024', unit: '%', better: 'higher' },
  },
  async fetch() {
    const script = aopsBundleUrl(await fetchText(url));
    const rows = aopsRows(await fetchText(script, {}, 3, 150000));
    requireAoPS(rows.length >= 13 && rows[0].metrics?.questions === 5328, 'incomplete board or new question set');
    return rows;
  },
};
export default board;
