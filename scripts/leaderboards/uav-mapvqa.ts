import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const feed = 'https://arxiv.org/html/2612.38404v1';
const digest = '4290aef3e7fb7a8b345327dbb8ada62afd0fc9eb62ca680bbea2676a9bb8e6e3';

// Section 4.1 assigns these seven models only the nested 800-question sample.
const subset = ['GPT-5.5', 'GPT-5', 'Claude Opus 4.7', 'Claude Sonnet 4.6', 'GPT-4o', 'Claude Haiku 4.5', 'GPT-4o Mini'];
const api = ['Qwen VL Max', 'Qwen VL Plus'];
const adapted = ['Qwen2.5-VL-32B', 'Qwen2.5-VL-7B', 'Gemma 3 27B', 'Gemma 3 12B'];
const tasks = {
  T1: 'Map to image', T2: 'Image to map', T3: 'Change detection', T4: 'Camera heading',
  T5: 'Vehicle position', T6: 'Building association', T7: 'Road association', T8: 'Relative direction',
};

function check(ok: unknown, detail: string): asserts ok {
  if (!ok) throw new Error('Review UAV-MapVQA ' + detail);
}

function accuracy(s: string) {
  check(/^\d{1,3}\.\d$/.test(s) && Number(s) <= 100, 'accuracy');
  return Number(s);
}

export function uavMapRows(article: string): LeaderboardRow[] {
  // arXiv puts Tables 2 and 3 in one figure. Its Overall cells are the authors' exact-match scores.
  const figures = article.split('<figure id="S4.T3"');
  check(figures.length === 2 && figures[1].includes('</figure>'), 'Tables 2 and 3');
  const figure = figures[1].split('</figure>')[0];
  const blocks = [...figure.matchAll(/<table id="([^"]+)"[^>]*>[\s\S]*?<\/table>/g)];
  check(blocks.length === 2 && paperTables(figure).length === 2, 'table count');
  const rows: LeaderboardRow[] = [];
  const visual = new Map<string, number>();
  const tabular = new Map<string, number>();
  for (const [i, [block, id]] of blocks.entries()) {
    const format = i === 0 ? 'Visual' : 'Tabular';
    const [head, ...body] = grid(paperTables(block)[0]);
    const header = ['Type', 'Model', ...Object.keys(tasks), 'Overall', ...(i ? ['\\boldsymbol{\\Delta}'] : [])];
    check(id === (i ? 'S4.T3.11' : 'S4.T3.4') && head?.join('|') === header.join('|'), format + ' header');
    const links = [...block.matchAll(/<tr id="([^"]+)"/g)];
    check(links.length === body.length + 1 && links.every(([_, link], j) => link === id + '.' + (j + 1)), format + ' links');
    const open = ['Minimax-01', ...adapted, ...(i ? [] : ['GeoChat'])];
    const models = [
      ...subset, ...api, ...open, ...adapted.map(m => m + ' FT'), ...(i ? [] : ['Chance', 'Human']),
    ];
    check(body.length === models.length, format + ' coverage');
    for (const [j, [group, model, ...cells]] of body.entries()) {
      check(model === models[j] && cells.length + 2 === header.length, format + ' roster');
      if (model === 'Chance' || model === 'Human') continue;
      const tuned = model.endsWith(' FT');
      check(group === (tuned ? 'Fine-tuned' : open.includes(model) ? 'Open-weight' : 'Proprietary'), model);
      if (subset.includes(model)) continue;
      const score = accuracy(cells[8]);
      const metrics: Record<string, number> = {};
      Object.keys(tasks).forEach((task, k) => { metrics[task] = accuracy(cells[k]); });
      if (i) {
        const change = cells[9];
        check(/^[+-]\d+\.\d$/.test(change) && Math.abs(score - visual.get(model)! - Number(change)) < 0.001, 'paired difference');
        metrics.change = Number(change);
        tabular.set(model, score);
      } else visual.set(model, score);
      rows.push({
        model, score, metrics, link: feed + '#' + links[j + 1][1],
        setting: format + (tuned ? ', 4-bit QLoRA on 12,800 questions' : ', zero-shot chain of thought'),
      });
    }
  }
  // Table 14 repeats some full scores beside the subset scores. Never import the subset.
  const [formats, sizes, ...pairs] = exactPaperGrid(article, 'A4.T14');
  check(formats?.join('|') === '|Visual|Visual|Tabular|Tabular' &&
    sizes?.join('|') === 'Model|3.2K|0.8K|3.2K|0.8K', 'Table 14 columns');
  const expected = new Set([...api, 'Minimax-01', 'GeoChat', ...adapted.slice(0, 2).flatMap(m => [m, m + ' FT'])]);
  for (const row of pairs) {
    const [model, image, , table] = row;
    check(row.length === 5 && expected.delete(model) && accuracy(image) === visual.get(model) &&
      (model === 'GeoChat' ? table === '–' : accuracy(table) === tabular.get(model)), 'Table 14 full scores');
  }
  check(!expected.size && visual.size === 12 && tabular.size === 11, 'Test-3.2K coverage');
  return rows;
}

export default {
  benchmark: 'uav-mapvqa', static: 'paper', url: feed + '#S4.T3', feed,
  terms: 'Deng et al. publish Tables 2, 3 and 14 in arXiv:2612.38404v1. The reader respects the arXiv crawl delay.',
  headline: 'Tables 2 and 3 give exact-match accuracy across all eight tasks on Test-3.2K. Visual and Tabular use the same 3,200 questions. The authors trained separate adapters for each map format.',
  aliasesOnly: true,
  // The paper does not identify the Gemma checkpoint type or the GeoChat size.
  // MiniMax-Text-01 cannot stand in for a vision model. Each FT row has its own adapter.
  aliases: {
    'Qwen VL Max': 'qwen-vl-max', 'Qwen VL Plus': 'qwen-vl-plus',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b', 'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  parts: Object.fromEntries(Object.entries(tasks).map(([id, name]) => [id, { name: id + ' ' + name, group: 'Task', unit: '%' }])),
  stats: {
    change: { name: 'Tabular minus Visual', unit: 'score', note: 'The authors report the change in overall accuracy in percentage points.' },
  },
  async fetch() { return uavMapRows(await checkedArticle(feed, digest)); },
} satisfies Leaderboard;
