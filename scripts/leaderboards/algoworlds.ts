import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://xzx34.github.io/AlgoWorlds/';

export default {
  benchmark: 'algoworlds',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official AlgoWorlds project page (arXiv:2608.29397).',
  headline: 'Exact optimality rate (%) on AlgoWorlds algorithmic decision environments from the official project page, with Feasibility, Reference utility, Information sufficiency, and Discovery coverage in stats.',
  stats: {
    infoSufficiencySd: { name: 'Information sufficiency SD', unit: 'score', note: 'Sample standard deviation over three trials in percentage points.' },
    discoveryCoverageSd: { name: 'Discovery coverage SD', unit: 'score', note: 'Sample standard deviation over three trials in percentage points.' },
    feasibility: { name: 'Feasibility', unit: '%', better: 'higher' },
    referenceUtility: { name: 'Reference utility', unit: '%', better: 'higher' },
    infoSufficiency: { name: 'Information sufficiency', unit: '%', better: 'higher' },
    discoveryCoverage: { name: 'Discovery coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(g[0]?.[0] ?? '') && /Exact optimality/i.test(g[1]?.[0] ?? ''),
    );
    if (!t) throw new Error('algoworlds: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 6) continue;
      const raw = cleanCell(r[0] ?? '')
        .replace(/^(?:Anthropic|OpenAI|Z\.ai|Google|DeepSeek|Qwen|Meta|xAI|Moonshot|MiniMax)\s+/i, '')
        .trim();
      if (!raw || isRefRow(raw)) continue;
      const opt = firstNum(r[1]);
      if (opt === undefined) continue;
      const metrics: Record<string, number> = {};
      const fea = firstNum(r[2]); if (fea !== undefined) metrics.feasibility = fea;
      const ref = firstNum(r[3]); if (ref !== undefined) metrics.referenceUtility = ref;
      const inf = firstNum(r[4]); if (inf !== undefined) metrics.infoSufficiency = inf;
      const dis = firstNum(r[5]); if (dis !== undefined) metrics.discoveryCoverage = dis;
      // The caption defines the two spreads as sample SDs across three trials.
      for (const [j,key] of [[4,'infoSufficiencySd'],[5,'discoveryCoverageSd']] as const) {
        const sd = cleanCell(r[j]).match(/±\s*(\d+(?:\.\d+)?)$/);
        if (sd) metrics[key] = Number(sd[1]);
      }
      rows.push({ model: guardSnapshot(raw), score: opt, metrics });
    }
    if (rows.length < 6) throw new Error(`algoworlds: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
