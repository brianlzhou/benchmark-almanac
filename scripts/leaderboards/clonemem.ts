// CloneMem tests long-term memory for personalized AI clones across 1,183 bilingual questions
// grounded in one to three years of digital traces. Table 3 compares three memory systems (A-Mem,
// Mem0, and Flat retrieval) at retrieval depths k = 5, 10, and 20 using two answer models
// (LLaMA-3.1-8B and GPT-4o-mini). Oracle rows using ground-truth context are skipped. QA
// Consistency (0 to 1) appears first in Table 3 and serves as the headline, with Choice Accuracy,
// Memory Helpfulness, and Memory Recall stored as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1549.pdf';

const board: Leaderboard = {
  benchmark: 'clonemem',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1549/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1549/.',
  headline: 'Table 3 reports four metrics per memory system and retrieval depth. The headline is QA Consistency (0 to 1), which appears first.',
  harnesses: 'system',
  stats: {
    choiceAcc: { name: 'Choice accuracy', unit: '%', better: 'higher' },
    helpfulness: { name: 'Memory helpfulness', unit: 'score', better: 'higher' },
    memRecall: { name: 'Memory recall', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 3: LLM-based evaluation of QA performance')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('LLaMA-3.1-8B') || !block.includes('GPT-4o-mini')) {
      throw new Error('CloneMem Table 3 missing');
    }
    const metricLines: { metric: string; vals: number[] }[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/(QA Cons\.|Choice Acc\.|Helpful\.|Mem\. Recall)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)\s*$/);
      if (!m) continue;
      metricLines.push({ metric: m[1], vals: m[2].trim().split(/\s+/).map(Number) });
    }
    if (metricLines.length !== 12) {
      throw new Error(`CloneMem Table 3 changed: expected 12 metric lines, got ${metricLines.length}`);
    }
    const ks = [5, 10, 20];
    const harnesses = ['A-Mem', 'Mem0', 'Flat'];
    const models: { name: string; offset: number }[] = [
      { name: 'LLaMA-3.1-8B', offset: 0 },
      { name: 'GPT-4o-mini', offset: 4 },
    ];
    const rows: LeaderboardRow[] = [];
    for (let ki = 0; ki < ks.length; ki++) {
      const slice = metricLines.slice(ki * 4, ki * 4 + 4);
      const qaCons = slice.find((x) => x.metric === 'QA Cons.')?.vals;
      const choiceAcc = slice.find((x) => x.metric === 'Choice Acc.')?.vals;
      const helpful = slice.find((x) => x.metric === 'Helpful.')?.vals;
      const memRecall = slice.find((x) => x.metric === 'Mem. Recall')?.vals;
      if (!qaCons || !choiceAcc || !helpful || !memRecall) {
        throw new Error(`CloneMem Table 3 missing metrics for k=${ks[ki]}`);
      }
      for (const { name, offset } of models) {
        // Index 0 within each model block is Oracle (ground-truth context), skipped
        for (let hi = 0; hi < harnesses.length; hi++) {
          const idx = offset + hi + 1;
          rows.push({
            model: name,
            harness: harnesses[hi],
            setting: `k=${ks[ki]}`,
            score: qaCons[idx],
            metrics: {
              choiceAcc: choiceAcc[idx],
              helpfulness: helpful[idx],
              memRecall: memRecall[idx],
            },
          });
        }
      }
    }
    return checked(rows, 18);
  },
};

export default board;
