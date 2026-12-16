import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText, parseHtmlTables } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://3d-grand.github.io';
const splits = ['random', 'popular', 'adversarial'] as const;
const header = ['3D-POPE', 'Model', 'Precision', 'Recall', 'F1 Score', 'Accuracy', 'Yes (%)'];
const stats: Record<string, BoardStat> = {
  meanF1: { name: 'Mean F1 score across splits', unit: '%', better: 'higher' },
};
for (const split of splits) {
  const name = split[0].toUpperCase() + split.slice(1);
  stats[split + 'Precision'] = { name: name + ' split precision', unit: '%', better: 'higher' };
  stats[split + 'Recall'] = { name: name + ' split recall', unit: '%', better: 'higher' };
  stats[split + 'F1'] = { name: name + ' split F1', unit: '%', better: 'higher' };
  stats[split + 'Yes'] = { name: name + ' split yes rate', unit: '%' };
}

export function popeRows(html: string): LeaderboardRow[] {
  // Dataset and its row spans appear in HTML comments on the published page.
  const visible = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const matches = parseHtmlTables(visible).filter((t) => t[0]?.[0] === '3D-POPE');
  if (matches.length !== 1 || JSON.stringify(matches[0][0]) !== JSON.stringify(header))
    throw new Error('3d-pope: check the visible table and its columns');

  const metricsByModel = new Map<string, Record<string, number>>();
  const seen = new Set<string>();
  let split: typeof splits[number] | undefined;
  for (const row of matches[0].slice(1)) {
    if (row.length === 7) {
      split = splits.find((key) => row[0].toLowerCase() === key);
      if (!split || seen.has(split)) throw new Error('3d-pope: missing or duplicate split');
      seen.add(split);
    }
    if (!split || (row.length !== 6 && row.length !== 7)) throw new Error('3d-pope: unexpected row');
    const [label, ...cells] = row.slice(-6);
    if (label === 'Random Baseline') continue;
    const model = label === 'Ours zero-shot (Grounding)' ? '3D-GRAND (zero-shot Grounding)' : label;
    const metrics = metricsByModel.get(model) ?? {};
    if (!label || Object.hasOwn(metrics, split)) throw new Error('3d-pope: missing or duplicate model');
    if (cells.some((s) => !/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100)) throw new Error('3d-pope: invalid percentage');
    const [precision, recall, f1, accuracy, yes] = cells.map(Number);
    metrics[split] = accuracy;
    metrics[split + 'Precision'] = precision;
    metrics[split + 'Recall'] = recall;
    metrics[split + 'F1'] = f1;
    metrics[split + 'Yes'] = yes;
    metricsByModel.set(model, metrics);
  }

  if (metricsByModel.size !== 4) throw new Error('3d-pope: review changed model list');
  return [...metricsByModel].map(([model, metrics]) => {
    if (splits.some((s) => !Object.hasOwn(metrics, s))) throw new Error('3d-pope: incomplete split coverage');
    const mean = (suffix: string) => Math.round((splits.reduce((sum, s) => sum + metrics[s + suffix], 0) / 3) * 100) / 100;
    metrics.meanF1 = mean('F1');
    return { model, score: mean(''), metrics };
  });
}

export default {
  benchmark: '3d-pope',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official 3D-GRAND / 3D-POPE project website (3d-grand.github.io, CVPR 2025).',
  headline: 'Plain unweighted mean binary object-presence accuracy (%) across Random, Popular, and Adversarial splits on ScanNet200 Val from the official 3D-POPE table.',
  parts: {
    random: 'Random split accuracy',
    popular: 'Popular split accuracy',
    adversarial: 'Adversarial split accuracy',
  },
  stats,
  async fetch() {
    return popeRows(await fetchText(URL));
  },
} satisfies Leaderboard;
