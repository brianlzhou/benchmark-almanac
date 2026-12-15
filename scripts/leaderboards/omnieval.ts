// OmniEval evaluates Chinese financial RAG across auto-generated and human-annotated question sets.
// The Hugging Face Space (NLPIR-RAG/OmniEval) is in RUNTIME_ERROR and its committed demo JSONs contain
// retriever names copied into generation_model, so this importer reads Table 4 of the official arXiv paper
// (2412.13018), which reports Close-Book and GTE-Qwen2-1.5B RAG results on both evaluation sets.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.13018';

interface SplitScores {
  rougeL: number;
  f1: number;
  acc: number;
  hal?: number;
  com: number;
  utl?: number;
  nac: number;
}

const board: Leaderboard = {
  benchmark: 'omnieval',
  static: 'paper',
  url: 'https://huggingface.co/spaces/NLPIR-RAG/OmniEval',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'The paper reports separate scores on auto-generated and human-annotated questions, so the headline is the plain mean of answer accuracy across both sets.',
  parts: {
    autoGen: { name: 'Auto-generated accuracy', group: 'Split' },
    humanAnnotated: { name: 'Human-annotated accuracy', group: 'Split' },
  },
  stats: {
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher', note: 'Mean ROUGE-L across both question sets on a 0 to 1 scale.' },
    f1: { name: 'F1', unit: 'score', better: 'higher', note: 'Mean token F1 across both question sets on a 0 to 1 scale.' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher', note: 'Mean answer completeness across both sets on a 0 to 1 scale.' },
    numericalAccuracy: { name: 'Numerical accuracy', unit: 'score', better: 'higher', note: 'Mean numerical accuracy across both sets on a 0 to 1 scale.' },
    hallucination: { name: 'Hallucination rate', unit: 'score', better: 'lower', note: 'Mean RAG hallucination rate across both sets on a 0 to 1 scale.' },
    utilization: { name: 'Context utilization', unit: 'score', better: 'higher', note: 'Mean RAG context utilization across both sets on a 0 to 1 scale.' },
  },
  aliases: {
    'Yi15-34B': 'yi-1-5-34b',
    'Llama3.1-70B-Instruct': 'llama-3-1-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html).map(grid).find((g) => g[0]?.[0] === 'Retriever' && g[0]?.[1] === 'Generator');
    if (!tbl) throw new Error('OmniEval Table 4 missing in arXiv HTML');

    let split: 'auto' | 'human' | undefined;
    const grouped = new Map<string, { model: string; setting: string; auto?: SplitScores; human?: SplitScores }>();
    for (const r of tbl.slice(1)) {
      const joined = r.join(' ').trim();
      if (/^Auto-generated evaluation set$/i.test(r[0] ?? '') || /Auto-generated evaluation set/i.test(joined)) {
        split = 'auto';
        continue;
      }
      if (/^Human-annotated evaluation set$/i.test(r[0] ?? '') || /Human-annotated evaluation set/i.test(joined)) {
        split = 'human';
        continue;
      }
      if (!split || r.length < 9) continue;
      const retriever = (r[0] ?? '').trim();
      const model = (r[1] ?? '').trim();
      const rougeL = num(r[2]);
      const f1 = num(r[3]);
      const acc = num(r[4]);
      const hal = num(r[5]);
      const com = num(r[6]);
      const utl = num(r[7]);
      const nac = num(r[8]);
      if (!model || rougeL === undefined || f1 === undefined || acc === undefined || com === undefined || nac === undefined) continue;
      const setting = /close-book/i.test(retriever) ? 'Closed-book' : `RAG (${retriever})`;
      const k = `${model}\0${setting}`;
      const entry = grouped.get(k) ?? { model, setting };
      entry[split] = { rougeL, f1, acc, ...(hal !== undefined ? { hal } : {}), com, ...(utl !== undefined ? { utl } : {}), nac };
      grouped.set(k, entry);
    }

    const mean = (a: number, b: number) => Number(((a + b) / 2).toFixed(4));
    const rows: LeaderboardRow[] = [];
    for (const { model, setting, auto, human } of grouped.values()) {
      if (!auto || !human) continue;
      const metrics: Record<string, number> = {
        autoGen: auto.acc,
        humanAnnotated: human.acc,
        rougeL: mean(auto.rougeL, human.rougeL),
        f1: mean(auto.f1, human.f1),
        completeness: mean(auto.com, human.com),
        numericalAccuracy: mean(auto.nac, human.nac),
      };
      if (auto.hal !== undefined && human.hal !== undefined) metrics.hallucination = mean(auto.hal, human.hal);
      if (auto.utl !== undefined && human.utl !== undefined) metrics.utilization = mean(auto.utl, human.utl);
      rows.push({
        model,
        setting,
        score: mean(auto.acc, human.acc),
        date: '2024-12-17',
        metrics,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
