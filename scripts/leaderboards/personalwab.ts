import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://hongrucai.github.io/PersonalWAB/leaderboard';
const paper = 'https://arxiv.org/abs/2410.17236';
const llama = 'LLaMA2-7B (PUMA tuning)';
const puma = 'PUMA (GPT-4o variant unspecified)';
const baselines = ['No Memory', 'Random Memory', 'Last Memory', 'Relevant Memory', 'ReAct', 'RecMind'];
const multiOnly = ['Reflection', 'InteRecAgent'];
const tasks = ['Search', 'Recommendation', 'Review', 'Overall'];

// Tables 5 and 6 use the same columns as the single-turn board. The full 768-token
// run appears in both tables and on the site. Keep only the five distinct variants.
const variants: [string, number[]][] = [
  ['no task-specific memory', [0.990, 0.643, 0.992, 0.008, 1, 0.496, 0.994, 0.373]],
  ['no supervised fine-tuning', [1, 0, 0.983, 0, 1, 0.160, 0.994, 0.054]],
  ['no preference optimization', [0.996, 0.648, 0.987, 0.047, 1, 0.529, 0.994, 0.399]],
  ['256 memory tokens', [0.997, 0.651, 0.985, 0.019, 1, 0.530, 0.994, 0.391]],
  ['512 memory tokens', [0.991, 0.648, 0.988, 0.032, 1, 0.531, 0.993, 0.395]],
];

function result(values: number[], multi: boolean) {
  const stride = multi ? 3 : 2;
  const percentage = (v: number) => Number((v * 100).toFixed(8));
  return {
    score: values[3 * stride + 1],
    metrics: {
      search: values[1], rec: values[stride + 1], review: values[2 * stride + 1],
      functionSearch: percentage(values[0]), functionRec: percentage(values[stride]),
      functionReview: percentage(values[2 * stride]), function: percentage(values[3 * stride]),
      ...(multi ? { searchSteps: values[2], recSteps: values[5], reviewSteps: values[8], steps: values[11] } : {}),
    },
  };
}

function parse(page: string): LeaderboardRow[] {
  const html = page.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const grids = tables(html).map(table => table.map(row => row.map(c => c.text)));
  const headings = [...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)].map(a => text(a[1]));
  if (!html.includes('https://github.com/HongruCai/PersonalWAB') || grids.length !== 3 ||
      headings.join('|') !== 'Single-turn Track|Multi-turn Track|Method Details' ||
      grids.flat().length !== (html.match(/<tr\b/gi) ?? []).length ||
      grids.flat(2).length !== (html.match(/<t[hd]\b/gi) ?? []).length) {
    throw new Error('PersonalWAB: incomplete board');
  }
  const [single, multi, methods] = grids;
  if (methods.shift()?.join('|') !== 'Method|Backbone|Author|Created|Paper|Code|Note') {
    throw new Error('PersonalWAB: changed method columns');
  }
  const details = new Map<string, string>();
  const expected = new Set([...baselines, ...multiOnly, 'PUMA']);
  for (const cells of methods) {
    const [method, backbone, author, created] = cells;
    if (cells.length !== 7 || !method || !backbone || !author || details.has(method) || !/^\d{4}-(?:0[1-9]|1[012])$/.test(created)) {
      throw new Error('PersonalWAB: ambiguous method');
    }
    if (expected.delete(method)) {
      const tuned = method === 'PUMA';
      if (created !== '2024-10' || backbone !== (tuned ? 'LLaMA2-7B & gpt-4o-mini' : 'gpt-4o-mini') ||
          author !== (tuned ? 'PersonalWAB' : 'Baseline')) throw new Error('PersonalWAB: changed backbone for ' + method);
    } else if (!/^[\w.-]+(?: [\w.-]+)*$/.test(backbone) || /^(?:unknown|n\.?a\.?|none|tbd|various|-+)$/i.test(backbone) ||
        !/^[\w.-]+(?: [\w.-]+)*$/.test(method) || /^PUMA\b/i.test(method)) {
      throw new Error('PersonalWAB: review new method ' + method);
    }
    details.set(method, backbone);
  }
  if (expected.size) throw new Error('PersonalWAB: missing method details');
  const rows: LeaderboardRow[] = [];
  const unused = new Set(details.keys());
  for (const [isMulti, grid] of [[false, single], [true, multi]] as const) {
    const track = isMulti ? 'Multi-turn' : 'Single-turn';
    const required = new Set([...baselines, ...(isMulti ? multiOnly : ['PUMA (LLaMA-7B)']), 'PUMA (gpt-4o)']);
    const labels = isMulti ? ['F. Acc', 'R. Acc', 'Avg. Steps'] : ['F. Acc', 'R. Acc'];
    if (grid.shift()?.join('|') !== ['Rank', 'Method', ...tasks].join('|') ||
        grid.shift()?.join('|') !== tasks.flatMap(() => labels).join('|')) {
      throw new Error('PersonalWAB: changed ' + track + ' columns');
    }
    const seen = new Set<string>();
    const ranks = new Set<string>();
    for (const [rank, method, ...cells] of grid) {
      if (!method || seen.has(method) || !/^[1-9]\d*$/.test(rank) || ranks.has(rank) || Number(rank) > grid.length ||
          cells.length !== labels.length * 4 || cells.some((s, i) =>
            labels[i % labels.length] === 'Avg. Steps'
              ? !/^\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s)) || Number(s) < 1
              : !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(s))) throw new Error('PersonalWAB: invalid row for ' + method);
      seen.add(method);
      ranks.add(rank);
      const original = required.delete(method);
      const tuned = method === 'PUMA (LLaMA-7B)';
      const ambiguous = method === 'PUMA (gpt-4o)';
      const harness = tuned || ambiguous ? 'PUMA' : method;
      const backbone = details.get(harness);
      if (!backbone || (!original && (harness === 'PUMA' || multiOnly.includes(method)))) {
        throw new Error('PersonalWAB: unidentified method ' + method);
      }
      unused.delete(harness);
      // Tables 3 and 4 abbreviate GPT-4o mini to GPT-4o. Appendix A.3 explicitly
      // identifies the snapshot for all baselines, and the board confirms mini.
      // The paper does not resolve that shorthand for the GPT-based PUMA runs.
      const model = tuned ? llama : ambiguous ? puma : original ? 'gpt-4o-mini-2024-07-18' : backbone;
      const setting = tuned ? 'Single-turn, 768 memory tokens' : track;
      rows.push({ model, setting, harness, ...(tuned ? { params: 7 } : {}), ...result(cells.map(Number), isMulti) });
    }
    if (required.size) throw new Error('PersonalWAB: incomplete board for ' + track);
  }
  if (unused.size) throw new Error('PersonalWAB: missing result rows');
  for (const [name, values] of variants) {
    rows.push({ model: llama, setting: 'Single-turn, ' + name, harness: 'PUMA', params: 7, link: paper, ...result(values, false) });
  }
  return rows;
}

export default {
  benchmark: 'personalwab',
  url,
  feed: url,
  terms: 'The authors publish the results on their project site and give five further PUMA variants in Tables 5 and 6 of arXiv 2410.17236 (CC BY-NC-SA 4.0).',
  headline: 'Overall result accuracy on search, recommendation and review ranges from 0 to 1. The single-turn and multi-turn tracks use different interaction limits. Appendix A.3 and Method Details identify GPT-4o mini for the baselines.',
  harnesses: 'system',
  parts: {
    search: { name: 'Search', unit: 'score', better: 'higher', group: 'Result accuracy' },
    rec: { name: 'Recommendation', unit: 'score', better: 'higher', group: 'Result accuracy' },
    review: { name: 'Review', unit: 'score', better: 'higher', group: 'Result accuracy' },
  },
  stats: {
    functionSearch: { name: 'Search function accuracy', unit: '%', better: 'higher' },
    functionRec: { name: 'Recommendation function accuracy', unit: '%', better: 'higher' },
    functionReview: { name: 'Review function accuracy', unit: '%', better: 'higher' },
    function: { name: 'Overall function accuracy', unit: '%', better: 'higher' },
    searchSteps: { name: 'Mean search steps', unit: 'count', better: 'lower' },
    recSteps: { name: 'Mean recommendation steps', unit: 'count', better: 'lower' },
    reviewSteps: { name: 'Mean review steps', unit: 'count', better: 'lower' },
    steps: { name: 'Mean steps per instruction', unit: 'count', better: 'lower' },
  },
  async fetch() { return parse(await fetchText(url, { redirect: 'error' }, 1)); },
} satisfies Leaderboard;
