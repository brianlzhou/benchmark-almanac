// C1 in Ai2's results companion includes three systems missing from the linked
// third-party leaderboard and the 54 per-set scores behind each mean. The late
// interaction comparison (C8) covers the same 54 sets. The development set has 28.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { specterLate } from '../lib/boards/specter-late.ts';
import { tables } from '../lib/html.ts';
import { fetchText, slug } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/allenai/specter3-results';
const feed = url + '/resolve/main/index.html';
const short: Record<string, string> = {
  'pplx-decider': 'decider 27B', 'zerank-2 + pplx-decider': 'zr-2 + decider', 'pplx-decider-flash': 'decider-flash',
  'Octen-Embedding-4B': 'Octen 4B', 'Qwen3-Embedding-4B': 'Qwen3 4B', 'harrier-0.6B': 'harrier 0.6B',
  'Qwen3-Embedding-0.6B': 'Qwen3 0.6B', 'Octen-Embedding-0.6B': 'Octen 0.6B', 'harrier-270M': 'harrier 270M',
  'SPECTER2 (proximity)': 'SPECTER2 prox.', 'SPECTER2 (ad-hoc query)': 'SPECTER2 query',
  'mxbai-large (S2 production)': 'mxbai (prod.)', 'patembed-large (no prompt)': 'patembed (no prompt)',
};
function pct(s: string) {
  const value = s?.replace(/\s*★$/, '');
  if (!/^(?:[01]?\.\d{3})$/.test(value) || Number(value) > 1) throw new Error('SPECTER-Bench: invalid score ' + s);
  return Math.round(Number(value) * 1000) / 10;
}
function size(s: string) {
  const match = s.match(/^(\d+(?:\.\d+)?)([BM])$/);
  if (!match || !(+match[1] > 0)) throw new Error('SPECTER-Bench: invalid model size ' + s);
  return +match[1] / (match[2] === 'B' ? 1 : 1000);
}
const board: Leaderboard = {
  benchmark: 'specter-bench', url, feed, static: 'paper',
  terms: 'Ai2 publishes the full technical report tables in a public Hugging Face Space with no separate score license.',
  headline: 'Mean nDCG@10 across all 54 test sets, expressed as a percentage. Each set has equal weight. Ai2 uses the public opt-in copies of the Asta data.',
  chart: {
    title: 'Test nDCG@10 against parameters',
    x: { key: 'paramsB', label: 'Total parameters', unit: 'B', better: 'lower', log: true },
    y: { key: 'score', label: 'Mean nDCG@10', unit: '%', better: 'higher' },
  },
  async fetch() { return primary(await fetchText(feed)); },
  async fetchWithTables(resolve, retrieved) {
    const html = await fetchText(feed);
    return { rows: primary(html), tables: { [board.benchmark]: specterLate(html, url, retrieved, resolve) } };
  },
};
function primary(html: string) {
  const section = html.split('<section id="main">')[1]?.split('</section>')[0];
  if (!section) throw new Error('SPECTER-Bench: missing test section');
  const [main, , sets, deep, shallow, recalls] = tables(section).map(t => t.map(row => row.map(c => c.text)));
  if (main[0].join('|') !== 'Model|Size|All (54)|Trained (17)|Held-out (9)|Test-only (28)|By domain (all test sets)' ||
      main[1].join('|') !== 'nDCG@10|MRR|nDCG@10|MRR|nDCG@10|MRR|nDCG@10|MRR|Science (32)|Patents (22)' ||
      deep[0][2] !== 'All (48)' || deep[1].length !== 12 || shallow[1].length !== 12 ||
      sets[0][0] !== 'Set' || recalls[0][1] !== 'Metric') throw new Error('SPECTER-Bench: unexpected C1 header');
  const parts: Record<string, BoardPart> = {
    trained: { name: 'Trained tasks (17)', group: 'Split' }, held: { name: 'Held-out tasks (9)', group: 'Split' },
    test: { name: 'Test-only tasks (28)', group: 'Split' }, science: { name: 'Science (32)', group: 'Domain' },
    patents: { name: 'Patents (22)', group: 'Domain' },
  };
  const stats: Record<string, BoardStat> = {
    paramsB: { name: 'Total parameters', unit: 'billions', better: 'lower' },
    mrr: { name: 'Mean reciprocal rank', unit: '%', better: 'higher' },
    mrrTrained: { name: 'Mean reciprocal rank on trained tasks', unit: '%', better: 'higher' },
    mrrHeld: { name: 'Mean reciprocal rank on held-out tasks', unit: '%', better: 'higher' },
    mrrTest: { name: 'Mean reciprocal rank on test-only tasks', unit: '%', better: 'higher' },
  };
  const rows = main.slice(2).filter(r => r.length > 1).map(([name, sizes, ...scores]) => {
    const label = short[name] ?? name;
    const col = sets[0].indexOf(label);
    if (scores.length !== 10 || col < 1) throw new Error('SPECTER-Bench: missing ' + name);
    const [score, mrr, trained, mrrTrained, held, mrrHeld, test, mrrTest, science, patents] = scores.map(pct);
    const models = name.split(' + ');
    const sizesB = sizes.split('+').map(size);
    if (models.length !== sizesB.length) throw new Error('SPECTER-Bench: inconsistent ensemble');
    const params = sizesB.reduce((a, b) => a + b, 0);
    const metrics: Record<string, number> = { paramsB: params, mrr, trained, mrrTrained, held, mrrHeld, test, mrrTest, science, patents };
    let group = '';
    let sum = 0;
    let count = 0;
    for (const r of sets.slice(1)) {
      if (r.length === 1) { group = r[0]; continue; }
      const key = 'rank-' + slug(r[0]);
      if (!group || key in metrics || r.length !== sets[0].length) throw new Error('SPECTER-Bench: bad task row');
      parts[key] = { name: r[0], group };
      metrics[key] = pct(r[col]);
      sum += metrics[key];
      count++;
    }
    if (count !== 54 || Math.abs(sum / count - score) > 0.101) throw new Error('SPECTER-Bench: inconsistent mean for ' + name);
    // Different measures on the same sets. These tables omit rerankers and DenseOn.
    for (const grid of [deep, shallow]) {
      const results = grid.slice(2).filter(r => r[0] === name);
      if (results.length === 0 && (name === 'DenseOn' || /decider|zerank/.test(name))) continue;
      if (results.length !== 1 || results[0].length !== 14) throw new Error('SPECTER-Bench: invalid retrieval scores for ' + name);
      for (const [i, metric] of grid[1].entries()) {
        const title = grid[0][2 + Math.floor(i / (grid === deep ? 3 : 2))];
        const key = (grid === deep ? 'deep-' : 'shallow-') + slug(title + ' ' + metric);
        if (!/^R@(50|100|500|1000)$/.test(metric) || key in metrics) throw new Error('SPECTER-Bench: invalid recall label');
        stats[key] = { name: title + ' ' + metric, unit: '%', better: 'higher' };
        metrics[key] = pct(results[0][i + 2]);
      }
    }
    const rcol = recalls[0].indexOf(label);
    if (rcol >= 6) {
      if (recalls.length !== 55) throw new Error('SPECTER-Bench: missing per-set recall');
      for (const r of recalls.slice(1)) {
        const key = 'recall-' + slug(r[0]);
        if (!('rank-' + slug(r[0]) in metrics) || !/^R@(50|500)$/.test(r[1]) || key in metrics) throw new Error('SPECTER-Bench: bad recall task');
        stats[key] = { name: r[0] + ' ' + r[1], unit: '%', better: 'higher' };
        metrics[key] = pct(r[rcol]);
      }
    }
    const variant = name.match(/^(.+) \((proximity|ad-hoc query|no prompt)\)$/);
    return { model: variant?.[1] ?? name, setting: variant?.[2], models: models.length > 1 ? models : undefined, params, score, metrics };
  });
  board.parts = parts;
  board.stats = stats;
  return verifyRows(rows, 23, 'SPECTER-Bench');
}
export default board;
