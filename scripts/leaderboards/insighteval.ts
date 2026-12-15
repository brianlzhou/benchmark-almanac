import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1729.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2511.22884';

const CHECKPOINTS: Record<string, string> = {
  'gpt-4o': 'gpt-4o-aug-2024',
  'deepseek-v3': 'deepseek-v3-0324',
  'claude-3.7-sonnet': 'claude-3-7-sonnet',
};

export default {
  benchmark: 'insighteval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from InsightEval (ACL 2026 Findings, Table 5), licensed under CC BY 4.0.`,
  harnesses: 'system',
  parts: {
    insights_f1_rouge1: { name: 'Insights F1 (ROUGE-1)', unit: 'score', better: 'higher' },
    summary_geval: { name: 'Summary (G-Eval)', unit: 'score', better: 'higher' },
    summary_rouge1: { name: 'Summary (ROUGE-1)', unit: 'score', better: 'higher' },
  },
  headline:
    'Insights F1 (G-Eval, 0 to 1 scale) from Table 5 of the InsightEval paper (ACL 2026 Findings), evaluated across LLM-only, single-agent, and multi-agent systems. Appendix Table 7 specifies GPT-4o (20240806), DeepSeek-V3 (20250324), and Claude 3.7 Sonnet (20250219).',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Baselines\s+Insights Recall\s+Insights Precision/i, /Table 5:\s*Comparative performance/i, 4000);
    const parsed = parsePdfRows(sec, {
      minNums: 8,
      maxNums: 8,
      skipRe: /^(?:Baselines|ROUGE-1|LLM-only|Single-Agent|Multi-Agents|Avg\.?)/i,
    });
    const rows = parsed.map((r) => {
      const m = r.label.match(/^(.+?)\s*\(([^)]+)\)$/);
      const rawModel = m ? m[2].trim() : r.label.trim();
      const harness = m ? m[1].trim() : 'LLM-only';
      const mappedModel = CHECKPOINTS[rawModel.toLowerCase()] ?? rawModel;
      return {
        model: mappedModel,
        harness,
        score: r.nums[5],
        metrics: {
          insights_f1_rouge1: r.nums[4],
          summary_geval: r.nums[7],
          summary_rouge1: r.nums[6],
        },
      };
    });
    if (rows.length < 10) throw new Error(`insighteval: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
