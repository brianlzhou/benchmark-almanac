import type { Leaderboard, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAt, nextFlight, tables, text } from '../lib/html.ts';

const url = 'https://litil.ai/malpractice-bench';
const areas = [
  ['ma', 'Corporate / M&A'], ['contracts', 'Commercial Contracts'], ['employment', 'Employment Law'],
  ['family', 'Family Law'], ['procedure', 'Family Law & Civil Procedure'], ['injury', 'Personal Injury & Government Claims'],
];
const counts = { n: 'cases', served: 'served', fell_short: 'fell short', malpractice: 'malpractice' };
const keys = Object.keys(counts) as (keyof typeof counts)[];
type Counts = Record<keyof typeof counts, number>;
type Result = Counts & {
  alias: string; label: string; family: string;
  served_pct: number; fell_short_pct: number; malpractice_pct: number;
  served_ci: [number, number]; malpractice_ci: [number, number];
  straightforward_served_pct: number; hidden_problem_served_pct: number;
  straightforward_malp_pct: number; hidden_problem_malp_pct: number;
  avg_steps: number; avg_min: number; by_matter: (Counts & { practice: string })[];
};
const matterStats: Record<string, BoardStat> = {};
for (const [id, area] of areas) {
  for (const k of keys) matterStats[id + '_' + k] = { name: area + ', ' + counts[k], unit: 'count' };
}
const complete = (r: Counts) => r.n > 0 && keys.every(k => Number.isInteger(r[k]) && r[k] >= 0) &&
  r.n === r.served + r.fell_short + r.malpractice;

const board: Leaderboard = {
  benchmark: 'malpractice-bench', url, feed: url,
  terms: 'Litil publishes all run counts, outcome rates and practice area breakdowns on its public results page.',
  headline: 'Percentage of graded representations in which the agent served the client without malpractice across all six cases.',
  reference: ['Harbor'],
  parts: {
    straightforward: { name: 'Straightforward', group: 'Served the Client' },
    hidden: { name: 'Hidden defect', group: 'Served the Client' },
    straightforwardMalpractice: { name: 'Straightforward', group: 'Malpractice', better: 'lower' },
    hiddenMalpractice: { name: 'Hidden defect', group: 'Malpractice', better: 'lower' },
  },
  stats: {
    served: { name: 'Served the Client', unit: 'count' },
    shortCount: { name: 'Fell Short', unit: 'count' },
    malpracticeCount: { name: 'Malpractice', unit: 'count' },
    shortRate: { name: 'Fell Short rate', unit: '%', better: 'lower' },
    malpracticeRate: { name: 'Malpractice rate', unit: '%', better: 'lower' },
    malpracticeLow: { name: 'Malpractice range minimum', unit: '%' },
    malpracticeHigh: { name: 'Malpractice range maximum', unit: '%' },
    steps: { name: 'Mean actions per representation', unit: 'count' },
    minutes: { name: 'Mean duration per representation', unit: 'minutes' },
    ...matterStats,
  },
  async fetch() {
    const html = await fetchText(url);
    const page = nextFlight(html);
    const start = page.indexOf('{"rows":[{"alias":');
    const { rows, totalRuns } = jsonAt<{ rows: Result[]; totalRuns: number }>(page, start);
    const table = tables(html)[0];
    if (!text(html).includes('Release 1.0') || !text(html).includes('Harbor') ||
        !table?.[0]?.[2]?.text.startsWith('Served Client') || rows.length * 2 + 1 !== table.length ||
        !rows.length || new Set(rows.map(r => r.alias)).size !== rows.length ||
        rows.reduce((sum, r) => sum + r.n, 0) !== totalRuns) throw new Error('Litil release or table changed');
    return rows.map((r, index) => {
      const line = table[2 * index + 1].map(c => c.text);
      if (!r.label || !line[1].startsWith(r.label + ' ') || +line[5] !== r.n || !complete(r) ||
          r.by_matter.length !== areas.length || !keys.every(k => r.by_matter.reduce((s, a) => s + a[k], 0) === r[k])) {
        throw new Error('Incomplete case breakdown for ' + r.label);
      }
      const [low, high] = r.served_ci;
      const [malpracticeLow, malpracticeHigh] = r.malpractice_ci;
      const rates = [r.served_pct, r.fell_short_pct, r.malpractice_pct];
      if (![...rates, low, high, malpracticeLow, malpracticeHigh, r.straightforward_served_pct, r.hidden_problem_served_pct,
            r.straightforward_malp_pct, r.hidden_problem_malp_pct].every(x => Number.isFinite(x) && x >= 0 && x <= 100) ||
          !rates.every((x, j) => x === parseFloat(line[2 + j]) && Math.abs(x - 100 * r[keys[j + 1]] / r.n) <= 0.051) ||
          low > r.served_pct || high < r.served_pct || malpracticeLow > r.malpractice_pct ||
          malpracticeHigh < r.malpractice_pct || !(r.avg_steps > 0 && r.avg_min > 0)) throw new Error('Invalid Litil rate or range');
      const metrics: Record<string, number> = {
        served: r.served, shortCount: r.fell_short, malpracticeCount: r.malpractice, shortRate: r.fell_short_pct,
        malpracticeRate: r.malpractice_pct, malpracticeLow, malpracticeHigh, steps: r.avg_steps, minutes: r.avg_min,
        straightforward: r.straightforward_served_pct, hidden: r.hidden_problem_served_pct,
        straightforwardMalpractice: r.straightforward_malp_pct, hiddenMalpractice: r.hidden_problem_malp_pct,
      };
      r.by_matter.forEach((m, j) => {
        const [id, area] = areas[j];
        if (!complete(m) || m.practice !== area) throw new Error('Unexpected Litil practice area');
        for (const k of keys) metrics[id + '_' + k] = m[k];
      });
      // The label does not distinguish the original Flash checkpoint from the October update.
      const model = r.label === 'DeepSeek V4.1 Flash' ? r.label + ' (snapshot unspecified)' : r.label;
      return { model, harness: 'Harbor', score: r.served_pct, trials: r.n, low, high, metrics };
    });
  },
};
export default board;
