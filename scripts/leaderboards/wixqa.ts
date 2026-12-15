// WixQA evaluates retrieval-augmented customer-support question answering across ExpertWritten, Simulated, and Synthetic splits over Wix Help Center articles.
// Tables 3, 4, and 5 of the benchmark-introducing paper publish F1, BLEU, ROUGE, Context Recall, and Factuality for four LLMs paired with BM25 and E5 retrievers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.08643';

const MODEL_MAP: Record<string, string> = {
  'claude 3.7': 'Claude 3.7 Sonnet',
  'gemini 2.0 flash': 'Gemini 2.0 Flash (snapshot unspecified)',
  'gpt 4o': 'GPT-4o (snapshot unspecified)',
  'gpt 4o mini': 'GPT-4o-mini (snapshot unspecified)',
};

const RETRIEVER_MAP: Record<string, string> = {
  bm25: 'BM25 retrieval',
  e5: 'E5 retrieval',
};

const board: Leaderboard = {
  benchmark: 'wixqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.08643',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.08643 with robots.txt allowing HTML access.',
  headline: 'Mean answer F1 across all 3 WixQA splits (ExpertWritten, Simulated, Synthetic) in Tables 3 to 5',
  parts: {
    expert_f1: 'ExpertWritten F1',
    simulated_f1: 'Simulated F1',
    synthetic_f1: 'Synthetic F1',
  },
  stats: {
    factuality: { name: 'Mean factuality', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const splitTables = tables.filter(
      tbl => tbl[1]?.[0] === 'Retrieval Model' && tbl[1]?.includes('Factuality') && tbl.length >= 10,
    );
    if (splitTables.length < 3) throw new Error('WixQA Tables 3 to 5 not found');

    type Acc = { f1s: number[]; facts: number[] };
    const byKey = new Map<string, Acc>();
    const order: [string, string][] = [];

    for (let s = 0; s < 3; s++) {
      for (const r of splitTables[s].slice(2)) {
        const ret = (r[0] ?? '').trim().toLowerCase();
        const gen = (r[1] ?? '').trim().toLowerCase();
        const f1 = num(r[2]);
        const fact = num(r[7]);
        if (!ret || !gen || f1 === undefined || fact === undefined) continue;
        const key = `${ret}||${gen}`;
        if (!byKey.has(key)) {
          byKey.set(key, { f1s: [], facts: [] });
          order.push([ret, gen]);
        }
        byKey.get(key)!.f1s.push(f1);
        byKey.get(key)!.facts.push(fact);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [ret, gen] of order) {
      const acc = byKey.get(`${ret}||${gen}`)!;
      if (acc.f1s.length !== 3) continue;
      const meanF1 = Math.round((acc.f1s.reduce((a, b) => a + b, 0) / 3) * 1000) / 1000;
      const meanFact = Math.round((acc.facts.reduce((a, b) => a + b, 0) / 3) * 1000) / 1000;
      rows.push({
        model: MODEL_MAP[gen] ?? gen,
        setting: RETRIEVER_MAP[ret] ?? ret,
        score: meanF1,
        metrics: {
          factuality: meanFact,
          expert_f1: acc.f1s[0],
          simulated_f1: acc.f1s[1],
          synthetic_f1: acc.f1s[2],
        },
      });
    }
    return checked(rows);
  },
};

export default board;
