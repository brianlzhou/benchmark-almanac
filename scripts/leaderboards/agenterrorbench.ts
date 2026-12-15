import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25370';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Llama-3.3-70B') return 'Llama-3.3-70B-Instruct';
  if (s === 'GPT-4o-mini') return guardSnapshot('GPT-4o-mini');
  if (s === 'Qwen3-Next-80B') return 'Qwen3-Next-80B-A3B (variant unspecified)';
  if (s === 'GPT-4.1') return 'GPT-4.1';
  return s;
}

export default {
  benchmark: 'agenterrorbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentErrorBench (arXiv:${ARXIV}, Figure 7(b) ablation table), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    errorType: { name: 'Error Type Accuracy', unit: '%', better: 'higher' },
    stepModule: { name: 'Step and Module Accuracy', unit: '%', better: 'higher' },
    allCorrect: { name: 'All Correct Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Critical error Step localization accuracy (%) across four base LLMs running AgentDebug from the Figure 7(b) ablation table of AgentErrorBench (arXiv:2509.25370), with Error Type, Step and Module, and strict All Correct accuracy in parts. Higher is better. Undated GPT-4o-mini and variant-unspecified Qwen3-Next-80B are guarded.',
  aliases: {
    'GPT-4.1': 'gpt-4-1',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.length >= 5 &&
        tbl.rows[0].includes('Base Model') &&
        tbl.rows[0].includes('Step+M'),
    );
    if (!t) throw new Error('agenterrorbench: Figure 7(b) base-model table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 5) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const step = firstNum(r[1]);
      const errorType = firstNum(r[2]);
      const stepModule = firstNum(r[3]);
      const allCorrect = firstNum(r[4]);
      if (
        step === undefined ||
        errorType === undefined ||
        stepModule === undefined ||
        allCorrect === undefined
      ) {
        continue;
      }
      rows.push({
        model: mapModel(rawModel),
        harness: 'AgentDebug',
        score: step,
        metrics: { errorType, stepModule, allCorrect },
      });
    }
    if (rows.length !== 4) throw new Error(`agenterrorbench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
