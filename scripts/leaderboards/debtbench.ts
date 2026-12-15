// DebtBench evaluates persona-enriched multi-turn debt-collection negotiation across 16 models acting as collectors.
// Table 2 reports Negotiation Ability (SR, AT, CR, CE), Agreement Rationality (SA, LS), and Interaction Experience
// (US, ES, CA); Table 9 specifies exact model checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  parsePdfRows,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.232.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o (Nov 2024)';
  if (/^GPT-o1-mini$/i.test(s)) return 'o1-mini';
  if (/^DeepSeek-R1$/i.test(s)) return 'DeepSeek-R1 (May 2025)';
  if (/^DeepSeek-V3$/i.test(s)) return guardSnapshot('DeepSeek-V3');
  if (/^Claude-4\.0$/i.test(s)) return 'Claude Sonnet 4';
  if (/^Gemini-2\.5$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  if (/^Kimi-K2$/i.test(s)) return 'Kimi K2 (Sep 2025)';
  if (/^Qwen3-235B$/i.test(s)) return 'Qwen3-235B-A22B';
  if (/^Llama-3-8B$/i.test(s)) return 'Llama-3-8B-Instruct';
  if (/^Llama-3-70B$/i.test(s)) return 'Llama-3-70B-Instruct';
  if (/^Qwen2\.5-72B$/i.test(s)) return 'Qwen2.5-72B-Instruct';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'debtbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.232/',
  feed: FEED,
  terms: 'Tables 2 and 9 from the DebtBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Table 2 reports nine negotiation and interaction metrics without a single numeric composite, so the headline uses Negotiation Success Rate (SR), the first column.',
  stats: {
    averageTurns: { name: 'Average turns (AT)', unit: 'count', better: 'lower' },
    collectionRate: { name: 'Collection Rate (CR)', unit: '%', better: 'higher' },
    collectionEfficiency: { name: 'Collection Efficiency (CE)', unit: 'score', better: 'higher' },
    shortTermAffordability: { name: 'Short-term Affordability (SA)', unit: '%', better: 'higher' },
    longTermSustainability: { name: 'Long-term Sustainability (LS)', unit: '%', better: 'higher' },
    userSatisfaction: { name: 'User Satisfaction (US)', unit: 'score', better: 'higher' },
    emotionSupport: { name: 'Emotion Support (ES)', unit: 'score', better: 'higher' },
    communicationAbility: { name: 'Communication Ability (CA)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Negotiation Ability\s+Agreement Rationality\s+Interaction Experience/,
      /Table 2:\s*The performances of advanced models as collectors/,
      5000,
    );
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [sr, at, cr, ce, sa, ls, us, es, ca] = r.nums;
      return {
        model: mapModel(r.label),
        score: sr,
        metrics: {
          averageTurns: at,
          collectionRate: cr,
          collectionEfficiency: ce,
          shortTermAffordability: sa,
          longTermSustainability: ls,
          userSatisfaction: us,
          emotionSupport: es,
          communicationAbility: ca,
        },
      };
    });
    if (rows.length < 16) throw new Error(`debtbench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
