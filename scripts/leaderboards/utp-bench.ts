// UTP-Bench evaluates uncertainty-aware travel planning across 504 cities in India over 3-day,
// 5-day, and 7-day horizons using Buffer Adequacy Score (BAS), Crowd-Aware Timing Score (CATS),
// and Transport Delay Absorption Score (TDAS) across three traveler risk profiles. Table 3 reports
// pass-rate, qualitative, and uncertainty metrics for GPT-5, Qwen3-14B, Mistral-7B-Instruct-v0.3,
// and Phi-4-mini-Instruct.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2065.pdf';

const MODELS = [
  'GPT-5',
  'Qwen3-14B',
  'Mistral-7B-Instruct-v0.3',
  'Phi-4-mini',
];

const board: Leaderboard = {
  benchmark: 'utp-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2065/',
  feed: FEED,
  terms: 'Table 3 from the UTP-Bench EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of Buffer Adequacy Score (BAS), Crowd-Aware Timing Score (CATS), and Transport Delay Absorption Score (TDAS) across 3-day, 5-day, and 7-day plans and three traveler risk profiles.',
  parts: {
    day3: { name: '3-day horizon', group: 'Horizon', unit: 'score', better: 'higher' },
    day5: { name: '5-day horizon', group: 'Horizon', unit: 'score', better: 'higher' },
    day7: { name: '7-day horizon', group: 'Horizon', unit: 'score', better: 'higher' },
    bas: { name: 'Buffer Adequacy (BAS)', group: 'Metric', unit: 'score', better: 'higher' },
    cats: { name: 'Crowd-Aware Timing (CATS)', group: 'Metric', unit: 'score', better: 'higher' },
    tdas: { name: 'Transport Delay Absorption (TDAS)', group: 'Metric', unit: 'score', better: 'higher' },
  },
  stats: {
    deliveryRate: { name: 'Delivery rate', unit: '%', better: 'higher' },
    cprMicro: { name: 'Commonsense Pass Rate (Micro)', unit: '%', better: 'higher' },
    cprMacro: { name: 'Commonsense Pass Rate (Macro)', unit: '%', better: 'higher' },
    hcprMicro: { name: 'Hard Constraint Pass Rate (Micro)', unit: '%', better: 'higher' },
    hcprMacro: { name: 'Hard Constraint Pass Rate (Macro)', unit: '%', better: 'higher' },
    finalPassRate: { name: 'Final Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Model\s+Category\s+CPR \(%\)\s+HCPR \(%\)/,
      /Table 3:\s*Combined pass-rate, qualitative/,
      4000,
    );

    const parsed: { horizon: string; nums: number[] }[] = [];
    for (const line of section.split(/\r?\n/)) {
      const m = line.match(/\b(3-day|5-day|7-day)\s+((?:\d+\.\d+\s*){20})$/);
      if (!m) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length === 20) parsed.push({ horizon: m[1], nums });
    }

    if (parsed.length !== 12) throw new Error(`UTP-Bench: expected 12 rows (4 models x 3 horizons) in Table 3, got ${parsed.length}`);

    const mean = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const rows: LeaderboardRow[] = [];

    for (let i = 0; i < 4; i++) {
      const block = parsed.slice(i * 3, i * 3 + 3);
      // Columns (20 numbers): 0=Del, 1=CPRMicro, 2=CPRMacro, 3=HCPRMicro, 4=HCPRMacro, 5=FinalPass,
      // 6..10=Tmeal,Tattr,Sspatial,Ppersona,Oord, 11..13=BAS(3), 14..16=CATS(3), 17..19=TDAS(3)
      const horizonScores = block.map((b) => mean(b.nums.slice(11, 20)));
      const bas = mean(block.flatMap((b) => b.nums.slice(11, 14)));
      const cats = mean(block.flatMap((b) => b.nums.slice(14, 17)));
      const tdas = mean(block.flatMap((b) => b.nums.slice(17, 20)));
      const score = round((bas + cats + tdas) / 3, 2);

      rows.push({
        model: guardSnapshot(MODELS[i]),
        score,
        metrics: {
          day3: horizonScores[0],
          day5: horizonScores[1],
          day7: horizonScores[2],
          bas,
          cats,
          tdas,
          deliveryRate: mean(block.map((b) => b.nums[0])),
          cprMicro: mean(block.map((b) => b.nums[1])),
          cprMacro: mean(block.map((b) => b.nums[2])),
          hcprMicro: mean(block.map((b) => b.nums[3])),
          hcprMacro: mean(block.map((b) => b.nums[4])),
          finalPassRate: mean(block.map((b) => b.nums[5])),
        },
      });
    }

    return rows;
  },
};

export default board;
