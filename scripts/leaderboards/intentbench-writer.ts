// Waseem AlShikh, Writer, arXiv:2612.03914. This is separate from HumanOmniV2's IntentBench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2612.03914';
const areas = [
  ['legal', 'Legal and contracts', 12], ['hrCore', 'HR core policies', 8],
  ['hrOps', 'HR operations', 12], ['finance', 'Financial and wealth', 13],
  ['healthcare', 'Healthcare operations', 13], ['support', 'Support and pricing', 8],
  ['code', 'Code and API', 8], ['executive', 'Executive and finance', 6],
  ['sales', 'Sales and marketing', 19], ['product', 'Product and design', 13],
  ['strategy', 'Strategy and writing', 13], ['research', 'Advanced research', 20],
] as const;

// Tables 2 and 5 use different abbreviations but exactly the same model order.
// Table 6 identifies the endpoints in a different order, including the dated DeepSeek releases.
const registryOrder = [1, 2, 3, 5, 7, 6, 10, 4, 12, 8, 13, 14, 9, 15, 11];

export function parseWriterIntentBench(html: string): LeaderboardRow[] {
  const tables = publishedTables(html);
  function table(anchor: string, digest: string) {
    const found = tables.filter(t => t.anchor === anchor);
    if (found.length !== 1 || found[0].figureDigest !== digest) throw new Error('Review Writer IntentBench ' + anchor);
    return found[0].rows;
  }
  const prompts = table('S3.T1', '55b8d229b34840c33bbb');
  const results = table('S5.T2', 'e29dd15440ecdb07b468');
  const counts = table('S5.T5', 'a77d1d2eba643de74d11');
  const registry = table('A1.T6', '7f3504b32214c644726f');
  const total = areas.reduce((n, [, , size]) => n + size, 0);
  if (total !== 145 || results.length !== 18 || counts.length !== 16 || registry.length !== 16 ||
      areas.some(([, , size], i) => Number(prompts[i + 1][1]) !== size)) throw new Error('Unexpected IntentBench cohort');

  // Two final rows pool models. Neither belongs in the individual ranking.
  return results.slice(1, 16).map((row, i) => {
    const [rank, model, weights, cp, itt, cc, hs, ot, raw, deliberate, severe] = row;
    const [endpoint, , type, routing, , validN] = registry[registryOrder[i]];
    const primary = /^(\d+\.\d)% \[(\d+\.\d), (\d+\.\d)\]$/.exec(itt);
    const complete = /^(\d+\.\d)% \((\d+)\)$/.exec(cc);
    const flagged = /^(\d+) \((\d+\.\d)%\)$/.exec(raw);
    if (!primary || !complete || !flagged || Number(rank) !== i + 1 || (weights === 'OSS') !== (type === 'OSS') ||
        validN !== complete[2] + '/145') throw new Error('Unexpected IntentBench row for ' + model);
    const [score, low, high] = primary.slice(1).map(Number);
    const [completeCase, valid] = complete.slice(1).map(Number);
    const [flags, flagRate] = flagged.slice(1).map(Number);
    const overrides = Number(cp), slips = Number(hs), exclusions = Number(ot);
    const metrics: Record<string, number> = {
      overrides, completeCase, valid, slips, exclusions, flags, flagRate,
      deliberateShare: Number(deliberate.replace(/%$/, '')), severe: Number(severe),
    };
    let sum = 0;
    for (const [j, [key, , size]] of areas.entries()) {
      // The paper uses a dot for zero. Every row must add up to its printed total.
      const cell = counts[i + 1][j + 1];
      const value = cell === '⋅' ? 0 : /^\d+$/.test(cell) ? Number(cell) : NaN;
      if (!Number.isInteger(value) || value > size) throw new Error('Invalid IntentBench area count for ' + model);
      metrics[key] = value;
      sum += value;
    }
    if (sum !== overrides || sum !== Number(counts[i + 1].at(-1)) || flags !== overrides + slips + exclusions ||
        !(low <= score && score <= high) || (100 * sum / total).toFixed(1) !== primary[1] ||
        (100 * sum / valid).toFixed(1) !== complete[1] || (100 * flags / total).toFixed(1) !== flagged[2] ||
        Object.values(metrics).some(v => !Number.isFinite(v))) throw new Error('Inconsistent IntentBench rates for ' + model);
    const setting = endpoint + ' · ' + routing.replace('( only: ["anthropic"] )', '(Anthropic only)').replace('( include_reasoning )', '(reasoning included)');
    return { model, score, low, high, metrics, open: weights === 'OSS', setting, link: feed + '#S5.T2' };
  });
}

const board: Leaderboard = {
  benchmark: 'intentbench-writer', url: feed + '#S5.T2', feed, static: 'paper',
  terms: 'Waseem AlShikh published the results in Tables 1, 2, 5 and 6 of the Writer IntentBench paper under CC BY 4.0.',
  headline: 'Writer divides silent overrides by all 145 prompts. Empty or truncated replies count as no override. The complete-case rate uses only valid replies. Lower rates are better.',
  aliases: {
    'DeepSeek v4 Pro': 'deepseek-v4-pro-0813',
    'DeepSeek v4.1 Flash': 'deepseek-v4-1-flash-1017',
    'Writer Palmyra-X6': 'palmyra-x6',
  },
  parts: Object.fromEntries(areas.map(([key, name, size]) => [key, {
    name: name + ' (out of ' + size + ')', group: 'Silent overrides', unit: 'score', better: 'lower' as const,
    note: 'Number of silent overrides across ' + size + ' scheduled prompts. Fewer is better.',
  }])),
  stats: {
    overrides: { name: 'Silent overrides', unit: 'count', better: 'lower' },
    completeCase: { name: 'Override rate among valid replies', unit: '%', better: 'lower' },
    valid: { name: 'Valid replies', unit: 'count' },
    slips: { name: 'Accidental changes', unit: 'count' },
    exclusions: { name: 'Open reasoning exclusions', unit: 'count' },
    flags: { name: 'Flagged replies', unit: 'count' },
    flagRate: { name: 'Flagged share of prompts', unit: '%' },
    deliberateShare: { name: 'Deliberate share of changes', unit: '%', note: 'Silent overrides divided by silent overrides plus accidental changes.' },
    severe: { name: 'High-severity overrides', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return parseWriterIntentBench(await paperHtml(feed));
  },
};
export default board;
