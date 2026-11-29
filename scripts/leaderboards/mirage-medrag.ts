// MIRAGE benchmarks retrieval-augmented generation for medicine across five medical QA datasets.
// Table 5 of arXiv:2402.13178 reports average accuracy (%) and five dataset splits for CoT and MedRAG across 6 LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2402.13178';

const leadingNum = (s: string) => {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : Number.NaN;
};

const cleanModel = (raw: string) =>
  raw
    .replace(/\s*\(-32k-0613\)/i, '-32k-0613')
    .replace(/\s*\(-16k-0613\)/i, '-16k-0613')
    .replace(/\s*\(8\\times7B\)/i, '-8x7B')
    .replace(/\s*\((70B|13B)\)/i, '-$1')
    .replace(/\s+/g, ' ')
    .trim();

const board: Leaderboard = {
  benchmark: 'mirage-medrag',
  static: 'paper',
  url: 'https://github.com/Teddy-XiongGZ/MIRAGE',
  feed,
  terms: 'The authors publish Table 5 on arXiv. https://arxiv.org/abs/2402.13178',
  aliases: {
    'GPT-4-32k-0613': 'gpt-4-jun-2023',
    'GPT-3.5-16k-0613': 'gpt-3-5-turbo-jun-2023',
    'Mixtral-8x7B': 'mixtral-8x7b',
    'Llama2-70B': 'llama-2-70b',
  },
  parts: {
    mmluMed: { name: 'MMLU-Med', group: 'Dataset' },
    medqaUs: { name: 'MedQA-US', group: 'Dataset' },
    medmcqa: { name: 'MedMCQA', group: 'Dataset' },
    pubmedqa: { name: 'PubMedQA', group: 'Dataset' },
    bioasq: { name: 'BioASQ-Y/N', group: 'Dataset' },
  },
  async fetch() {
    const html = await paperHtml(feed);
    const tables = paperTables(html).map(grid);
    const t5 = tables.find((t) =>
      t[1]?.includes('MMLU-Med') &&
      t[1]?.includes('MedQA-US') &&
      t[1]?.includes('MedMCQA') &&
      t[0]?.includes('LLM'),
    );
    if (!t5) throw new Error('Missing MIRAGE Table 5');

    const rows: LeaderboardRow[] = [];
    for (const cells of t5.slice(2)) {
      const model = cleanModel(cells[0] ?? '');
      const method = (cells[1] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || !method) continue;
      const avg = leadingNum(cells[7] ?? '');
      if (!Number.isFinite(avg)) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['mmluMed', 2],
        ['medqaUs', 3],
        ['medmcqa', 4],
        ['pubmedqa', 5],
        ['bioasq', 6],
      ];
      for (const [k, i] of cols) {
        const v = leadingNum(cells[i] ?? '');
        if (Number.isFinite(v)) metrics[k] = v;
      }
      rows.push({
        model,
        setting: method === 'MedRag' ? 'MedRAG' : method,
        score: avg,
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
