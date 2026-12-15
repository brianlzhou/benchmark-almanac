import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.19319';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^o4-mini$/i.test(s)) return 'o4-mini';
  if (/^Gemini-2\.5-flash$/i.test(s)) return guardSnapshot('Gemini 2.5 Flash');
  if (/^Qwen3$/i.test(s)) return 'Qwen3-32B';
  if (/^LLaMA-3\.3$/i.test(s)) return 'Llama-3.3-70B-Instruct';
  return s;
}

function normalizeSetting(raw: string): string {
  return cleanLtxCell(raw)
    .replace(/^Single\s+turn\b/i, 'Single-turn')
    .replace(/^Single\s+Turn\b/i, 'Single-turn')
    .replace(/\s+/g, ' ')
    .trim();
}

export default {
  benchmark: 'fhir-agentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FHIR-AgentBench (arXiv:${ARXIV}, Table A2), licensed under CC BY 4.0.`,
  stats: {
    precision: { name: 'FHIR Retrieval Precision', unit: '%', better: 'higher' },
    recall: { name: 'FHIR Retrieval Recall', unit: '%', better: 'higher' },
  },
  headline:
    'Answer Correctness (%) scaled from 0 to 1 proportions across five agentic FHIR architectures in Table A2 of FHIR-AgentBench (arXiv:2509.19319), with FHIR retrieval precision and recall (%) in stats. Sec. 4.3 specifies Qwen3-32B and Llama-3.3-70B, and undated Gemini 2.5 Flash is guarded.',
  aliases: {
    'o4-mini': 'o4-mini',
    'Qwen3-32B': 'qwen3-32b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table A2\b/i.test(tbl.caption) && /FHIR-AgentBench/i.test(tbl.caption),
    );
    if (!t) throw new Error('fhir-agentbench: Table A2 not found');

    const rows: LeaderboardRow[] = [];
    let currentSetting = '';
    for (const r of t.rows.slice(1)) {
      const label = cleanLtxCell(r[0]);
      if (!label) continue;
      const p = firstNum(r[1]);
      const rec = firstNum(r[2]);
      const ac = firstNum(r[3]);
      if (p === undefined && rec === undefined && ac === undefined) {
        currentSetting = normalizeSetting(label);
        continue;
      }
      if (!currentSetting || p === undefined || rec === undefined || ac === undefined) continue;
      rows.push({
        model: mapModel(label),
        setting: currentSetting,
        score: round(ac * 100, 1),
        metrics: {
          precision: round(p * 100, 1),
          recall: round(rec * 100, 1),
        },
      });
    }
    if (rows.length !== 20) throw new Error(`fhir-agentbench: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
