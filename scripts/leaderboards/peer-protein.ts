// PEER publishes an integrated MRR and fourteen per-task grids. A slash in its
// rank vector means a task was not evaluated. The MRR uses the other ranks.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://torchprotein.ai/benchmark';
const tasks = [
  ['fluorescence', 'Fluorescence Prediction', 'Spearman’s Rho'],
  ['stability', 'Stability Prediction', 'Spearman’s Rho'],
  ['beta', 'Beta-lactamase Activity Prediction', 'Spearman’s Rho'],
  ['solubility', 'Solubility Prediction', 'Acc'],
  ['localization', 'Subcellular Localization Prediction', 'Acc'],
  ['binary', 'Binary Localization Prediction', 'Acc'],
  ['contact', 'Contact Prediction', 'L/5 Precision'],
  ['fold', 'Fold Classification', 'Acc'],
  ['structure', 'Secondary Structure Prediction', 'Acc'],
  ['yeast', 'Yeast PPI Prediction', 'Acc'],
  ['human', 'Human PPI Prediction', 'Acc'],
  ['ppiAffinity', 'PPI Affinity Prediction', 'RMSE'],
  ['pdbbind', 'PLI Affinity Prediction on PDBbind', 'RMSE'],
  ['bindingdb', 'PLI Affinity Prediction on BindingDB', 'RMSE'],
] as const;
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  covered: { name: 'Tasks included in the mean', unit: 'count', better: 'higher' },
  overallRank: { name: 'Published MRR rank', unit: 'count', better: 'lower' },
};
for (const [key, name, metric] of tasks) {
  const unit = metric === 'Acc' || metric === 'L/5 Precision' ? '%' : 'score';
  parts[key] = { name, unit, group: metric === 'Acc' ? 'Accuracy' : metric, better: metric === 'RMSE' ? 'lower' : 'higher' };
  stats[key + 'Sd'] = { name: name + ' standard deviation', unit, note: 'Standard deviation over three runs.' };
  stats[key + 'Params'] = { name: name + ' parameters', unit: 'millions' };
  stats[key + 'DeviceCount'] = { name: name + ' GPUs', unit: 'count', note: 'Published count of 32 GB Tesla V100 devices for this entry.' };
  stats[key + 'Rank'] = { name: name + ' rank', unit: 'count', better: 'lower' };
}

const board: Leaderboard = {
  benchmark: 'peer-protein', url, feed: url, parts, stats,
  terms: 'TorchProtein publishes PEER results in public HTML tables with no robots.txt restriction on this page.',
  headline: 'Mean reciprocal rank over the tasks PEER reports for each method. Some methods lack results on one or more tasks.',
  async fetch() {
    const html = await fetchText(url);
    const titles = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => text(m[1]));
    const [[head, ...summary], ...details] = tables(html);
    if (head[2].text !== 'MRR' || details.length !== tasks.length || !text(html).includes('averaged over three runs')) {
      throw new Error('PEER: missing leaderboard or changed evaluation');
    }
    const rows = new Map<string, LeaderboardRow>();
    if (head[0].text !== 'Rank') throw new Error('PEER: missing summary ranks');
    for (const [rank, method, mrr, ranks, reference] of summary) {
      if (!/^[1-9]\d*$/.test(rank.text)) throw new Error('PEER: invalid summary rank');
      const model = method.text;
      const vector = ranks.text.slice(1, -1).split(', ');
      const valid = vector.filter((v) => v !== '/');
      const mean = valid.reduce((total, v) => total + 1 / +v, 0) / valid.length;
      const score = Number(mrr.text);
      if (!model || rows.has(model) || !mrr.text || !Number.isFinite(score) || vector.length !== 14 ||
          !Number.isFinite(mean) || Math.abs(score - mean) > 0.00051) throw new Error('PEER: invalid rank vector for ' + model);
      const metrics: Record<string, number> = { covered: valid.length, overallRank: +rank.text };
      vector.forEach((v, i) => { if (v !== '/') metrics[tasks[i][0] + 'Rank'] = +v; });
      const link = reference.html.match(/href="(https?:\/\/[^"]+)"/)?.[1];
      rows.set(model, { model, score, metrics, link, trials: 3 });
    }
    for (const [i, [header, ...results]] of details.entries()) {
      const [key, name, metric] = tasks[i];
      if (titles[i] !== 'Leaderboard for ' + name || header[2].text !== 'Test ' + metric || header[5].text !== '#Params') {
        throw new Error('PEER: changed task table for ' + name);
      }
      if (header[6].text !== 'Hardware') throw new Error('PEER: missing hardware column');
      for (const [rank, method, value, , , size, hardware] of results) {
        const devices = hardware.text.match(/^([1-9]\d*) × Tesla V100 \(32GB\)$/);
        if (!devices) throw new Error('PEER: changed device specification');
        const metrics = rows.get(method.text)?.metrics;
        const pair = value.text.match(/^(\d+(?:\.\d+)?) ± (\d+(?:\.\d+)?)$/);
        const params = Number(size.text.replaceAll(',', ''));
        if (!metrics || key in metrics || metrics[key + 'Rank'] !== +rank.text || !pair ||
            !Number.isInteger(params) || params <= 0) throw new Error('PEER: inconsistent ' + name + ' for ' + method.text);
        metrics[key] = +pair[1];
        metrics[key + 'Sd'] = +pair[2];
        metrics[key + 'Params'] = params / 1_000_000;
        metrics[key + 'DeviceCount'] = +devices[1];
      }
      for (const { model, metrics } of rows.values()) {
        if (metrics && key + 'Rank' in metrics && !(key in metrics)) throw new Error('PEER: missing ' + name + ' for ' + model);
      }
    }
    return verifyRows([...rows.values()], 19, 'PEER');
  },
};
export default board;
