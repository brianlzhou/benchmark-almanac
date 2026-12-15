import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

// The original WISE table uses a different judge, prompt set and weights.
const feed = 'https://raw.githubusercontent.com/PKU-YuanGroup/WISE/main/leadboard.md';
const domains = ['culture', 'time', 'space', 'biology', 'physics', 'chemistry'];
const header = ['Rank', 'Model', 'Overall', ...domains.map(k => k.toUpperCase()), 'Samples', 'Complete'];
function value(s: string) {
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(s)) throw Error('Bad WISE Verified value');
  return Number(s);
}
export function parseVerified(source: string): LeaderboardRow[] {
  const lines = source.split(/\r?\n/).filter(line => line.trim().startsWith('|'));
  const cells = lines.map(s => s.trim().slice(1, -1).split('|').map(c => c.trim()));
  if (!source.includes('WISE Verified Batch Results') || !source.includes('Qwen3.5-35B-A3B') ||
      JSON.stringify(cells[0]) !== JSON.stringify(header) || cells.length < 31 ||
      !cells[1].every(c => /^:?-+:?$/.test(c))) throw Error('Missing WISE Verified ranking');
  const seen = new Set<string>();
  return cells.slice(2).map(r => {
    const model = r[1]?.replace(/ \(w\/ CoT\)$/, '');
    if (!model || r.length !== header.length || r[10] !== 'yes' || r[9] !== '1000' ||
        !/^\d+$/.test(r[0]) || seen.has(r[1].toLowerCase())) throw Error('Invalid or incomplete WISE Verified row');
    seen.add(r[1].toLowerCase());
    const metrics: Record<string, number> = { samples: Number(r[9]) };
    domains.forEach((k, i) => { metrics[k] = value(r[i + 3]); });
    return { model, setting: r[1] === model ? 'WISE_Verified' : 'WISE_Verified, CoT', score: value(r[2]), metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'wise-verified',
  url: 'https://github.com/PKU-YuanGroup/WISE/blob/main/leadboard.md', feed,
  terms: 'The WISE authors publish the Verified ranking in their public repository.',
  headline: 'Qwen3.5-35B-A3B judges each image on a binary scale. The authors specify 40% weight to culture and 12% to each of five other domains.',
  parts: Object.fromEntries(domains.map(k => [k, { name: k[0].toUpperCase() + k.slice(1), group: 'Domain' }])),
  stats: { samples: { name: 'Samples evaluated', unit: 'count' } },
  async fetch() { return parseVerified(await fetchText(feed, {}, 1)); },
};
export default board;
