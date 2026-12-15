import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.28569';
const N_WITH_TOOL = 425;
const N_WITHOUT_TOOL = 1500;
const N_TOTAL = N_WITH_TOOL + N_WITHOUT_TOOL;

function normModel(raw: string): string {
  const s = cleanText(raw);
  if (s === 'DeepSeek-R1') return 'DeepSeek-R1 (snapshot unspecified)';
  if (s === 'GPT-4o-0806') return 'GPT-4o-2024-08-06';
  if (s === 'GPT-5-mini-0807-global') return 'GPT-5-mini';
  if (s === 'GPT-5.2-1211-Global') return 'GPT-5.2';
  if (s === 'GPT-5-0807-Global') return 'GPT-5';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'cirrusbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation across cloud service tickets with tool-call requirement (425 tasks) and without tool-call requirement (1,500 tasks, Table 3) in CirrusBench (arXiv:2603.28569, CC BY 4.0).',
  headline: 'Task-weighted Pass@1 Success Rate (%) across all 1,925 real-world multi-turn cloud technical support tickets (425 with tool-call requirements and 1,500 without tool-call requirements).',
  parts: {
    withTool: { name: 'With Tool-Call (Pass@1)', unit: '%', better: 'higher', note: 'Pass@1 task success rate (%) on the 425 tickets requiring tool calls (Table 3).' },
    withoutTool: { name: 'Without Tool-Call (Pass@1)', unit: '%', better: 'higher', note: 'Pass@1 task success rate (%) on the 1,500 tickets without tool-call requirements (Table 3).' },
  },
  stats: {
    passAt2WithTool: { name: 'Pass@2 SR (With Tool)', unit: '%', better: 'higher', note: 'Pass@2 task success rate (%) on the 425 tool-call tickets (Table 3).' },
    passAt2WithoutTool: { name: 'Pass@2 SR (Without Tool)', unit: '%', better: 'higher', note: 'Pass@2 task success rate (%) on the 1,500 non-tool tickets (Table 3).' },
    atprWithTool: { name: 'Task Progression (With Tool)', unit: '%', better: 'higher', note: 'Average Task Progression Rate (%) on tool-call tickets (Table 3).' },
    atprWithoutTool: { name: 'Task Progression (Without Tool)', unit: '%', better: 'higher', note: 'Average Task Progression Rate (%) on non-tool tickets (Table 3).' },
    aneiWithTool: { name: 'Efficiency ANEI (With Tool)', unit: '%', better: 'higher', note: 'Average Normalized Efficiency Index (%) on tool-call tickets (Table 3).' },
    aneiWithoutTool: { name: 'Efficiency ANEI (Without Tool)', unit: '%', better: 'higher', note: 'Average Normalized Efficiency Index (%) on non-tool tickets (Table 3).' },
    aljWithTool: { name: 'LLM Judge ALJ (With Tool)', unit: 'score', better: 'higher', note: 'Average LLM Judge score (0 to 1 scale) on tool-call tickets (Table 3).' },
    aljWithoutTool: { name: 'LLM Judge ALJ (Without Tool)', unit: 'score', better: 'higher', note: 'Average LLM Judge score (0 to 1 scale) on non-tool tickets (Table 3).' },
    amtlWithTool: { name: 'Output Tokens (With Tool)', unit: 'tokens', better: 'lower', note: 'Average multi-turn output tokens per ticket on tool-call tickets (Table 3, lower is better).' },
    amtlWithoutTool: { name: 'Output Tokens (Without Tool)', unit: 'tokens', better: 'lower', note: 'Average multi-turn output tokens per ticket on non-tool tickets (Table 3, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findTable(html, /Table\s+3\s*:.*Evaluation of various models.*CirrusBench/i);
    const entries: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      if (r.length < 17) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Models?$/i.test(raw)) continue;
      const p1W = num(r[1]), p1Wo = num(r[2]);
      if (p1W == null || p1Wo == null) continue;
      const weighted = Math.round(((N_WITH_TOOL * p1W + N_WITHOUT_TOOL * p1Wo) / N_TOTAL) * 100) / 100;
      const metrics: Record<string, number> = {
        withTool: p1W,
        withoutTool: p1Wo,
      };
      const p2W = num(r[3]); if (p2W != null) metrics.passAt2WithTool = p2W;
      const p2Wo = num(r[4]); if (p2Wo != null) metrics.passAt2WithoutTool = p2Wo;
      const atprW = num(r[5]); if (atprW != null) metrics.atprWithTool = atprW;
      const atprWo = num(r[6]); if (atprWo != null) metrics.atprWithoutTool = atprWo;
      const aljW = num(r[7]); if (aljW != null) metrics.aljWithTool = aljW;
      const aljWo = num(r[8]); if (aljWo != null) metrics.aljWithoutTool = aljWo;
      const aneiW = num(r[9]); if (aneiW != null) metrics.aneiWithTool = aneiW;
      const aneiWo = num(r[10]); if (aneiWo != null) metrics.aneiWithoutTool = aneiWo;
      const amtlW = num(r[15]); if (amtlW != null) metrics.amtlWithTool = Math.round(amtlW);
      const amtlWo = num(r[16]); if (amtlWo != null) metrics.amtlWithoutTool = Math.round(amtlWo);
      entries.push({ model: normModel(raw), score: weighted, metrics });
    }
    return entries;
  },
};

export default board;
