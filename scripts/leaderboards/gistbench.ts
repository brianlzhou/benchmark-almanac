import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.29112';

// Exact HF model IDs from Table 23 (Appendix J)
function normModel(raw: string): string {
  const s = cleanText(raw).replace(/-\s+/g, '-');
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1';
  if (s === 'Qwen3-VL-235B') return 'Qwen3-VL-235B-A22B-Instruct';
  if (s === 'DeepSeek-R1-Distill-70B') return 'DeepSeek-R1-Distill-Llama-70B';
  if (s === 'Qwen2.5-72B') return 'Qwen2.5-72B-Instruct';
  if (s === 'Qwen2-7B') return 'Qwen2-7B-Instruct';
  if (s === 'Claude 4.6') return 'Claude 4.6 (variant unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'gistbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  aliases: {
    // Table 23 specifies deepseek-ai/DeepSeek-R1 (Jan 2025)
    'DeepSeek-R1': 'deepseek-r1',
  },
  terms: 'Median Interest Groundedness F1 and Interest Specificity across four primary datasets (Table 3, model IDs verified in Table 23) in GISTBench (arXiv:2603.29112, CC BY 4.0).',
  headline: 'Mean median Interest Groundedness F1 (%) across four user-interest extraction datasets (Synthetic, KuaiRec, Amazon Music, and Goodreads).',
  parts: {
    syntheticIgF1: { name: 'Synthetic IG F1', unit: '%', better: 'higher', note: 'Median Interest Groundedness F1 (%) on the Synthetic dataset (Table 3).' },
    kuairecIgF1: { name: 'KuaiRec IG F1', unit: '%', better: 'higher', note: 'Median Interest Groundedness F1 (%) on KuaiRec (Table 3).' },
    amazonMusicIgF1: { name: 'Amazon Music IG F1', unit: '%', better: 'higher', note: 'Median Interest Groundedness F1 (%) on Amazon Music (Table 3).' },
    goodreadsIgF1: { name: 'Goodreads IG F1', unit: '%', better: 'higher', note: 'Median Interest Groundedness F1 (%) on Goodreads (Table 3).' },
    meanIs: { name: 'Mean Interest Specificity', unit: '%', better: 'higher', note: 'Mean median Interest Specificity (%) across the four primary datasets (Table 3).' },
    syntheticIs: { name: 'Synthetic IS', unit: '%', better: 'higher', note: 'Median Interest Specificity (%) on the Synthetic dataset (Table 3).' },
    kuairecIs: { name: 'KuaiRec IS', unit: '%', better: 'higher', note: 'Median Interest Specificity (%) on KuaiRec (Table 3).' },
    amazonMusicIs: { name: 'Amazon Music IS', unit: '%', better: 'higher', note: 'Median Interest Specificity (%) on Amazon Music (Table 3).' },
    goodreadsIs: { name: 'Goodreads IS', unit: '%', better: 'higher', note: 'Median Interest Specificity (%) on Goodreads (Table 3).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Median IG F1.*across the four primary benchmark datasets/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      if (r.length < 9) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Model$/i.test(raw)) continue;
      const synF1 = num(r[1]), synIs = num(r[2]);
      const kuF1 = num(r[3]), kuIs = num(r[4]);
      const amF1 = num(r[5]), amIs = num(r[6]);
      const grF1 = num(r[7]), grIs = num(r[8]);
      if (synF1 == null || kuF1 == null || amF1 == null || grF1 == null) continue;
      const meanF1 = Math.round(((synF1 + kuF1 + amF1 + grF1) / 4) * 100) / 100;
      const metrics: Record<string, number> = {
        syntheticIgF1: synF1,
        kuairecIgF1: kuF1,
        amazonMusicIgF1: amF1,
        goodreadsIgF1: grF1,
      };
      if (synIs != null && kuIs != null && amIs != null && grIs != null) {
        metrics.meanIs = Math.round(((synIs + kuIs + amIs + grIs) / 4) * 100) / 100;
        metrics.syntheticIs = synIs;
        metrics.kuairecIs = kuIs;
        metrics.amazonMusicIs = amIs;
        metrics.goodreadsIs = grIs;
      }
      entries.push({ model: normModel(raw), score: meanF1, metrics });
    }
    return entries;
  },
};

export default board;
