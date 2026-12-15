import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.34.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2412.09569';

const ROW_RE =
  /^\s*([A-Za-z0-9.\-_]+)\s+(Reward|Numeric|Likert|Anchor|TokenProbs)\s+(Mean|Median|Win-Rate|BT)\s+(\.\d{3}|\d\.\d{3})\s*$/;

export default {
  benchmark: 'justrank',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from JuStRank (ACL Anthology 2025.acl-long.34, Table 2), licensed under CC BY 4.0.',
  headline:
    'Best-performing Kendall Tau correlation with Chatbot Arena gold system rankings (0 to 1 scale, higher is better) across judge realizations and aggregation methods for each of the 18 unique judge models in Appendix Table 2 (following Table 1), with best Bradley-Terry, Mean, and Win-Rate correlations reported as stats.',
  aliases: {
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'Mistral-large-instruct-2407': 'mistral-large-2-jul-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'Llama-3-1-70b-instruct': 'llama-3-1-70b-instruct',
    'Skywork-Llama-3.1-8B-v0.2': 'skywork-reward-llama-3-1-8b-v0-2',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3-70b-instruct': 'llama-3-70b',
    'Mixtral-8x22B-instruct-v0.1': 'mixtral-8x22b',
    'Internlm2-7b-reward': 'internlm2-7b-reward',
    'Internlm2-20b-reward': 'internlm2-20b-reward',
    'Mixtral-8x7B-instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Eurus-RM-7b': 'eurus-rm-7b',
  },
  stats: {
    btTau: {
      name: 'Best Bradley-Terry Tau',
      unit: 'score',
      better: 'higher',
      note: 'Highest Kendall Tau correlation achieved using Bradley-Terry (BT) aggregation (Table 2).',
    },
    meanTau: {
      name: 'Best Mean Aggregation Tau',
      unit: 'score',
      better: 'higher',
      note: 'Highest Kendall Tau correlation achieved using Mean aggregation (Table 2).',
    },
    winRateTau: {
      name: 'Best Win-Rate Aggregation Tau',
      unit: 'score',
      better: 'higher',
      note: 'Highest Kendall Tau correlation achieved using Win-Rate aggregation (Table 2).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Judge Model\s+Realization\s+Aggregation\s+Agreement\s*\(τ\s*\)/i,
      /Table 2:\s*Judges by ranking performance/i,
      15000,
    );

    const byModel = new Map<
      string,
      { best: number; bt?: number; mean?: number; winRate?: number }
    >();

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(ROW_RE);
      if (!m) continue;
      const model = guardSnapshot(m[1]);
      const agg = m[3];
      const tau = Number(m[4]);
      if (!Number.isFinite(tau)) continue;
      const rec = byModel.get(model) ?? { best: -Infinity };
      if (tau > rec.best) rec.best = tau;
      if (agg === 'BT' && (rec.bt === undefined || tau > rec.bt)) rec.bt = tau;
      if (agg === 'Mean' && (rec.mean === undefined || tau > rec.mean)) rec.mean = tau;
      if (agg === 'Win-Rate' && (rec.winRate === undefined || tau > rec.winRate)) rec.winRate = tau;
      byModel.set(model, rec);
    }

    if (byModel.size !== 18) {
      throw new Error(`justrank: expected 18 unique judge models in Table 2, got ${byModel.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel.entries()) {
      const metrics: Record<string, number> = {};
      if (rec.bt !== undefined) metrics.btTau = rec.bt;
      if (rec.mean !== undefined) metrics.meanTau = rec.mean;
      if (rec.winRate !== undefined) metrics.winRateTau = rec.winRate;
      rows.push({
        model,
        score: rec.best,
        metrics,
      });
    }
    return rows;
  },
} satisfies Leaderboard;
