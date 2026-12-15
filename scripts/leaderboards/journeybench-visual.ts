import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const site = 'https://journeybench.github.io/';
const feed = site + 'static/data/leaderboard_content.json';
const parts = {
  mcot: { name: 'Multimodal chain of thought', unit: '%', better: 'higher' },
  multi: { name: 'Multi-image VQA', unit: '%', better: 'higher' },
  textRecall: { name: 'Text retrieval R@1', unit: '%', better: 'higher' },
  imageRecall: { name: 'Image retrieval R@1', unit: '%', better: 'higher' },
  caption: { name: 'Captioning', unit: 'score', better: 'higher', note: 'CIDEr on images of imaginary scenes.' },
  hallucination: { name: 'VQA with hallucination triggers', unit: '%', better: 'higher' },
} as const;
const columns = ['MCOT', 'Multi-image VQA', 'Text R@1', 'Image R@1', 'Captioning', 'VQA + Hall. Trig.'];
const header = ['Mean Rank', 'Method', ...columns];
// The project inserts zeros even when the paper reports no experiment (Tables 1 and 3).
// Omit only the known placeholders. Any positive update, or a real zero in another cell, survives.
const noRetrieval = new Set([
  'GPT-4o', 'LLaVA-Next-Qwen 110B', 'LLaVA-Next-Llama3-8B', 'VILA-Llama3-8B', 'Mantis-Idefics2-8B',
  'GPT-4V', 'CogVLM v2 (Llama3)-19B', 'InstructBLIP-Flan-T5-XXL-12B', 'MiniGPT4-Vicuna13B',
  'mPLUG-Owl v2-9.2B', 'MiniGPT4-Llama2-7B', 'mPLUG-Owl-7.2B',
]);
const noMulti = new Set([
  'LLaVA-Next-Qwen 110B', 'LLaVA-Next-Llama3-8B', 'BEiT3 Large-0.7B', 'Blip-2-FlanXXL-12B',
  'CogVLM v2 (Llama3)-19B', 'InstructBLIP-Flan-T5-XXL-12B', 'MiniGPT4-Vicuna13B',
  'mPLUG-Owl v2-9.2B', 'MiniGPT4-Llama2-7B', 'mPLUG-Owl-7.2B',
]);
function numeric(value: unknown, key: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (key !== 'caption' && value > 100)) {
    throw new Error('Invalid JourneyBench ' + key);
  }
  return value;
}
const board: Leaderboard = {
  benchmark: 'journeybench-visual',
  feed,
  url: site + '#leaderboard',
  terms: 'Public JourneyBench results from the authors of the generated-image evaluation at NeurIPS 2024.',
  headline: 'The site ranks models by its published mean rank. Lower is better. Task coverage varies by model. Blank results indicate unreported tests.',
  parts,
  async fetch() {
    const html = await fetchText(site, {}, 1);
    if (!html.includes('src="./static/js/index.js"') || tables(html).filter(t => t[0]?.map(c => c.text).join('|') === header.join('|')).length !== 1) {
      throw new Error('JourneyBench leaderboard changed');
    }
    const renderer = await fetchText(site + 'static/js/index.js', {}, 1);
    if (!renderer.includes('TABLE_CONTENT_BASE = "./static/data/leaderboard_content.json"') ||
        !renderer.includes('sortTable(0,true)') || !renderer.includes('dir = "asc"')) {
      throw new Error('JourneyBench source or ranking changed');
    }
    const source = JSON.parse(await fetchText(feed, {}, 1)) as Record<string, unknown>[];
    if (!Array.isArray(source)) throw new Error('Expected a JourneyBench array');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const row of source) {
      const model = row.Method;
      if (typeof model !== 'string' || !model.trim() || seen.has(model) ||
          Object.keys(row).length !== header.length || !header.every(k => Object.hasOwn(row, k))) throw new Error('Invalid JourneyBench row');
      seen.add(model);
      if (['Human', 'Random Basline'].includes(model)) {
        if (row['Mean Rank'] !== '-') throw new Error('Unexpected JourneyBench reference rank');
        continue;
      }
      const score = row['Mean Rank'];
      if (typeof score !== 'number' || !Number.isFinite(score) || score < 1 || score > source.length - 2) throw new Error('Invalid JourneyBench mean rank');
      const metrics: Record<string, number> = {};
      for (const [i, k] of Object.keys(parts).entries()) {
        const value = numeric(row[columns[i]], k);
        if (value === 0 && ((k === 'multi' && noMulti.has(model)) || (k.endsWith('Recall') && noRetrieval.has(model)))) continue;
        metrics[k] = value;
      }
      // The paper predates the default GPT-4o match by six months. It never identifies a checkpoint.
      const name = model === 'GPT-4o' ? 'GPT-4o (NeurIPS 2024)' : model;
      rows.push({ model: name, score, metrics });
    }
    if (rows.length < 14 || !['Human', 'Random Basline'].every(m => seen.has(m))) throw new Error('Incomplete JourneyBench results');
    return rows;
  },
};
export default board;
