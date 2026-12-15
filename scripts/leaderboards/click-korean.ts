// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// CLIcK tests Korean cultural and linguistic intelligence across eleven categories from official exams and textbooks.
// Table 5 reports category accuracies and domain averages for Korean Culture and Korean Language across 13 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2403.06412';
const r2 = (v: number) => Math.round(v * 100) / 100;

const ROW_KEYS: Record<string, string> = {
  'Korean Culture|History': 'history',
  'Korean Culture|Geography': 'geography',
  'Korean Culture|Law': 'law',
  'Korean Culture|Politics': 'politics',
  'Korean Culture|Society': 'society',
  'Korean Culture|Tradition': 'tradition',
  'Korean Culture|Economy': 'economy',
  'Korean Culture|Pop culture': 'popCulture',
  'Korean Culture|Average': 'culture',
  'Korean Language|Textual': 'textual',
  'Korean Language|Functional': 'functional',
  'Korean Language|Grammar': 'grammar',
  'Korean Language|Average': 'language',
};

const board: Leaderboard = {
  benchmark: 'click-korean',
  static: 'paper',
  url: 'https://arxiv.org/abs/2403.06412',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2403.06412 with robots.txt allowing HTML access.',
  headline: 'The paper reports Korean Culture and Korean Language averages separately without a combined overall score, so this is the plain mean of those two domain averages from Table 5.',
  parts: {
    culture: { name: 'Korean Culture average', unit: '%', better: 'higher' },
    language: { name: 'Korean Language average', unit: '%', better: 'higher' },
    history: { name: 'History', group: 'Korean Culture', unit: '%', better: 'higher' },
    geography: { name: 'Geography', group: 'Korean Culture', unit: '%', better: 'higher' },
    law: { name: 'Law', group: 'Korean Culture', unit: '%', better: 'higher' },
    politics: { name: 'Politics', group: 'Korean Culture', unit: '%', better: 'higher' },
    society: { name: 'Society', group: 'Korean Culture', unit: '%', better: 'higher' },
    tradition: { name: 'Tradition', group: 'Korean Culture', unit: '%', better: 'higher' },
    economy: { name: 'Economy', group: 'Korean Culture', unit: '%', better: 'higher' },
    popCulture: { name: 'Pop culture', group: 'Korean Culture', unit: '%', better: 'higher' },
    textual: { name: 'Textual', group: 'Korean Language', unit: '%', better: 'higher' },
    functional: { name: 'Functional', group: 'Korean Language', unit: '%', better: 'higher' },
    grammar: { name: 'Grammar', group: 'Korean Language', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = paperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.some((c) => c === 'Polyglot-Ko') && g.some((r) => r[1] === 'History') && g.some((r) => r[1] === 'Grammar'));
    if (!t) throw new Error('CLIcK Table 5 not found');

    const models: string[] = [];
    for (let x = 2; x < t[0].length; x++) {
      const fam = (t[0][x] ?? '').trim();
      const size = (t[1][x] ?? '').trim();
      models.push(size && size !== fam ? `${fam} ${size}` : fam);
    }

    const metricsByCol: Record<string, number>[] = models.map(() => ({}));
    for (const r of t.slice(2)) {
      const key = ROW_KEYS[`${(r[0] ?? '').trim()}|${(r[1] ?? '').trim()}`];
      if (!key) continue;
      for (let i = 0; i < models.length; i++) {
        const v = num(r[i + 2]);
        if (v !== undefined) metricsByCol[i][key] = v;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const m = metricsByCol[i];
      if (m.culture === undefined || m.language === undefined) continue;
      rows.push({
        model: models[i],
        score: r2((m.culture + m.language) / 2),
        metrics: m,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
