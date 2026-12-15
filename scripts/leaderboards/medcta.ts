import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.11702';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Exact endpoint verified in Tables 12 and 14 of arXiv:2606.11702
const MODEL_ALIAS: Record<string, string> = {
  'Gemini-3-flash-lite': 'gemini-3.1-flash-lite-preview',
  'GPT-oss-20B': 'gpt-oss-20b',
  'Deepseek-llm-7b-chat': 'DeepSeek-LLM-7B-Chat',
  'DeepSeek-R1-Distill-7B': 'DeepSeek-R1-Distill-Qwen-7B',
};

const board: Leaderboard = {
  benchmark: 'medcta',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Outcome Goal Accuracy (G_acc, %) across 107 clinician-validated multimodal clinical tasks from Table 4 of arXiv:2606.11702. Step-by-step tool-use metrics and clinical reasoning quality scores are in stats.',
  headline: 'Outcome Goal Accuracy (G_acc) on 107 multimodal clinical tool tasks (Table 4)',
  stats: {
    instAcc: { name: 'InstAcc', unit: '%', better: 'higher', note: 'Protocol and output-format compliance per step (Table 4)' },
    toolAcc: { name: 'ToolAcc', unit: '%', better: 'higher', note: 'Next-tool selection accuracy given reference history (Table 4)' },
    argAcc: { name: 'ArgAcc', unit: '%', better: 'higher', note: 'Syntactic and clinical validity of predicted tool arguments (Table 4)' },
    summAcc: { name: 'SummAcc', unit: '%', better: 'higher', note: 'Intermediate evidence summarization accuracy (Table 4)' },
    faithfulness: { name: 'Clinical Faithfulness', unit: '%', better: 'higher', note: 'Logical consistency of intermediate clinical reasoning (Table 4)' },
    contextIntegration: { name: 'Context Integration', unit: '%', better: 'higher', note: 'Integration of multimodal clinical context (Table 4)' },
    semanticCompleteness: { name: 'Semantic Completeness', unit: '%', better: 'higher', note: 'Coverage of clinically necessary findings (Table 4)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /Main results of MedCTA/i.test(t.caption));
    if (!t4) throw new Error('medcta: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const raw = r[1]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const inst = firstNum(r[2]);
      const tool = firstNum(r[3]);
      const arg = firstNum(r[4]);
      const summ = firstNum(r[5]);
      const faith = firstNum(r[6]);
      const ctx = firstNum(r[7]);
      const comp = firstNum(r[8]);
      const gacc = firstNum(r[9]);
      if (gacc === undefined) continue;

      const metrics: Record<string, number> = {};
      if (inst !== undefined) metrics.instAcc = round(inst);
      if (tool !== undefined) metrics.toolAcc = round(tool);
      if (arg !== undefined) metrics.argAcc = round(arg);
      if (summ !== undefined) metrics.summAcc = round(summ);
      if (faith !== undefined) metrics.faithfulness = round(faith);
      if (ctx !== undefined) metrics.contextIntegration = round(ctx);
      if (comp !== undefined) metrics.semanticCompleteness = round(comp);

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({ model: mapped, score: round(gacc), metrics });
    }
    return rows;
  },
};

export default board;
