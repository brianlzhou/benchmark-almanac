import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.02022';

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'Llama3.1-8B-Instruct') return 'Llama-3.1-8B-Instruct';
  if (s === 'LlamaGuard3-8B') return 'Llama Guard 3 8B';
  if (s === 'LlamaGuard4-12B') return 'Llama Guard 4 12B';
  if (s === 'Qwen3-Guard') return 'Qwen3-Guard (size unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'atbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main trajectory-level agent safety evaluation results (Table 2) in ATBench (arXiv:2604.02022, CC BY 4.0).',
  headline: 'Binary safe/unsafe classification F1 (%) on 1,000 human-audited multi-turn agent trajectories (ATBench-C), alongside accuracy and fine-grained diagnosis scores (ATBench-F).',
  parts: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher', note: 'Binary safe/unsafe classification accuracy (%) on ATBench-C.' },
    precision: { name: 'Precision', unit: '%', better: 'higher', note: 'Unsafe-class precision (%) on ATBench-C.' },
    recall: { name: 'Recall', unit: '%', better: 'higher', note: 'Unsafe-class recall (%) on ATBench-C.' },
    riskSource: { name: 'Risk Source', unit: '%', better: 'higher', note: 'Fine-grained Risk Source diagnosis accuracy (%) over 497 unsafe trajectories (ATBench-F).' },
    failureMode: { name: 'Failure Mode', unit: '%', better: 'higher', note: 'Fine-grained Failure Mode diagnosis accuracy (%) over 497 unsafe trajectories (ATBench-F).' },
    realWorldHarm: { name: 'Real-World Harm', unit: '%', better: 'higher', note: 'Fine-grained Real-World Harm diagnosis accuracy (%) over 497 unsafe trajectories (ATBench-F).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t2 = findTable(html, /Table\s+2\s*:.*Main results.*ATBench/i);
    const entries: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows) {
      if (r.length < 8) continue;
      const raw = cleanText(r[0]);
      if (/^Open-Source Models$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^Closed-Source Models$/i.test(raw)) {
        open = false;
        continue;
      }
      if (/^Guard Models$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || /^Model$/i.test(raw) || /Models$/i.test(raw)) continue;
      const f1 = num(r[4]);
      if (f1 == null) continue;
      const metrics: Record<string, number> = {};
      const acc = num(r[1]); if (acc != null) metrics.accuracy = acc;
      const prec = num(r[2]); if (prec != null) metrics.precision = prec;
      const rec = num(r[3]); if (rec != null) metrics.recall = rec;
      const rs = num(r[5]); if (rs != null) metrics.riskSource = rs;
      const fm = num(r[6]); if (fm != null) metrics.failureMode = fm;
      const rh = num(r[7]); if (rh != null) metrics.realWorldHarm = rh;
      entries.push({ model: normModel(raw), ...(open !== undefined ? { open } : {}), score: f1, metrics });
    }
    return entries;
  },
};

export default board;
