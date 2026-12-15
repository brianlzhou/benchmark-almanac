import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const pages = ['qwen1.5', 'qwen2', 'qwen2.5-llm'].map(p => 'https://qwenlm.github.io/blog/' + p + '/');
const protocol = 'Multi-Understanding (BELEBELE 5-shot, XCOPA 5-shot, XWinograd 5-shot, XStoryCloze 0-shot, PAWS-X 5-shot)';
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

// The Qwen1.5 report has models in rows. Qwen2 and Qwen2.5 put the models in columns.
// In all three reports the five-task Understanding score is distinct from Exams, Math and Translation.
function comparison(html: string, report: number): string[][][] {
  const grids = tables(html).map(t => t.map(r => r.map(c => c.text)));
  if (report === 0) {
    const tasks = grids.find(t => t[0]?.join() === 'Dataset,Category,Method/Metric,Languages')?.filter(r => r[1] === 'Understanding');
    const t = grids.filter(t => t[0]?.join() === 'Models,Exams,Understanding,Math,Translation');
    if (!tasks || digest(tasks) !== '5a2f7a47d97317c1ff2bb1b64c2ab83a889d6926747ad122df083a5c4b366251' || t.length !== 1) {
      throw new Error('Review Qwen1.5 multilingual tasks, settings or heading');
    }
    return [t[0].slice(1).map(r => [r[0], r[2]])];
  }
  if (!text(html).includes(protocol)) throw new Error('Review the Multi-Understanding task setup');
  return grids.filter(t => t[0]?.[0] === 'Datasets').flatMap(t =>
    t.filter(r => r[0] === 'Multi-Understanding').map(r => {
      if (r.length !== t[0].length) throw new Error('Missing score column');
      return t[0].slice(1).map((m, i) => [m, r[i + 1]]);
    }),
  );
}

export default {
  benchmark: 'multilingual-understanding',
  static: 'paper',
  host: 'Qwen',
  url: pages[0],
  feed: pages[0],
  terms: 'These public Qwen release reports publish their fixed benchmark comparisons in HTML tables.',
  headline: 'Qwen reports average accuracy on BELEBELE, XCOPA, XWinograd, XStoryCloze and PAWS-X. Each model links to the first Qwen report that lists its score.',
  async fetch(): Promise<LeaderboardRow[]> {
    const data: string[][][][] = [];
    for (const [i, page] of pages.entries()) data.push(comparison(await fetchText(page), i));
    if (digest(data) !== 'bf84f9aa25c61359b062bb9498f8e92f5c7294c9b2a24d2ada5049fc6cf062e0') {
      throw new Error('Review changes in the eight Qwen comparison tables');
    }
    const rows = new Map<string, LeaderboardRow>();
    for (const [i, sections] of data.entries()) for (const [label, value] of sections.flat()) {
      if (value === '-') continue; // Jamba and Llama-3-405B have no reported value.
      const name = label === 'Llama3-8B' ? 'Llama-3-8B' : label;
      const prev = rows.get(name);
      if (prev) {
        // Later reports round the earlier two-decimal scores to one digit.
        if (Math.abs(prev.score - Number(value)) > 0.05) throw new Error('Conflicting Multi-Understanding results');
        continue;
      }
      const model = name === 'GPT-4' || name === 'GPT-3.5' ? name + ' (snapshot unspecified)'
        : name === 'Mistral-7B' ? name + ' (version unspecified)' : name;
      const row: LeaderboardRow = { model, score: Number(value), link: pages[i] };
      const size = name.match(/-(\d+(?:\.\d+)?)B(?:-A14B)?$/);
      if (size) row.params = Number(size[1]);
      rows.set(name, row);
    }
    return [...rows.values()];
  },
} satisfies Leaderboard;
