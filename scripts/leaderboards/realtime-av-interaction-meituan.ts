import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2511.00279';

function cleanModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'realtime-av-interaction-meituan',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Tables 15 and 16 of arXiv:2511.00279 (Meituan LongCat Team, 2025).',
  headline: 'Human-evaluated real-time audio-visual interaction score (0 to 3 scale, higher is better) from Table 15 of arXiv:2511.00279, with qualitative good-case percentages from Table 16 in stats.',
  aliases: {
    'LongCat-Flash-Omni': 'longcat-flash-omni',
  },
  stats: {
    realtimeness: { name: 'Real-timeness good-case rate', unit: '%', better: 'higher' },
    humanLikeness: { name: 'Human-likeness good-case rate', unit: '%', better: 'higher' },
    paralinguistic: { name: 'Paralinguistic understanding good-case rate', unit: '%', better: 'higher' },
    relevance: { name: 'Relevance good-case rate', unit: '%', better: 'higher' },
    accuracy: { name: 'Accuracy good-case rate', unit: '%', better: 'higher' },
    memory: { name: 'Memory capability good-case rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t15 = tables.find(
      (g) => g.length >= 2 && /LongCat-Flash-Omni/i.test(g[0]?.join(' ') ?? '') && /^Score$/i.test(g[1]?.[0] ?? ''),
    );
    const t16 = tables.find(
      (g) => g.length >= 7 && /LongCat-Flash-Omni/i.test(g[0]?.join(' ') ?? '') && /Real-timeness/i.test(g[1]?.[0] ?? ''),
    );
    if (!t15) throw new Error('realtime-av-interaction-meituan: Table 15 not found');
    const statMap: Record<string, string> = {
      'real-timeness': 'realtimeness',
      'human-likeness': 'humanLikeness',
      'paralinguistic understanding': 'paralinguistic',
      relevance: 'relevance',
      accuracy: 'accuracy',
      'memory capability': 'memory',
    };
    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < t15[0].length; c++) {
      const model = cleanModel(t15[0][c] ?? '');
      const score = num(t15[1][c]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      if (t16) {
        const c16 = t16[0].findIndex((h) => cleanModel(h ?? '') === model);
        if (c16 >= 1) {
          for (const r of t16.slice(1)) {
            const k = statMap[(r[0] ?? '').replace(/\s+/g, ' ').trim().toLowerCase()];
            const v = num(r[c16]);
            if (k && v !== undefined) metrics[k] = v;
          }
        }
      }
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length !== 8) throw new Error(`realtime-av-interaction-meituan: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
