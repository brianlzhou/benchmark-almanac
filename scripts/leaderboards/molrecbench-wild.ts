import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.05832';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'InternVL3.5': 'internvl3-5-241b-a28b',
  'GPT-5': 'gpt-5',
  'Intern-S1': 'intern-s1',
  'GLM-4.5V': 'glm-4-5v',
};

export default {
  benchmark: 'molrecbench-wild',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MolRecBench-Wild (arXiv:2605.05832, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    simplified_graph: { name: 'Simplified Graph Exact Match', group: 'Representations', unit: '%', better: 'higher' },
    graph: { name: 'Full Molecular Graph Exact Match', group: 'Representations', unit: '%', better: 'higher' },
  },
  headline:
    'SMILES semantic molecular equivalence accuracy (%) on MolRecBench-Wild across expert OCSR models, VLMs, reasoning VLMs, and commercial tools from Table 2 of arXiv:2605.05832. Higher is better. Table 2 caption specifies InternVL3.5-241B-A28B for InternVL3.5. Undated GPT-4o, Qwen-VL-Max, and Gemini 2.5 Pro remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Evaluation results of different methods on MolRecBench-Wild/i.test(
          t.caption,
        ) && t.rows.some((r) => r[0] === 'MolScribe'),
    );
    if (!tbl) throw new Error('molrecbench-wild: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Method|SMILES-based|Graph-based|Vision Language|Vision Reasoning|Tools)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const smiles = firstNum(r[1]);
      if (smiles === undefined) continue;
      const simp = firstNum(r[2]);
      const graph = firstNum(r[3]);
      const metrics: Record<string, number> = {};
      if (simp !== undefined) metrics.simplified_graph = simp;
      if (graph !== undefined) metrics.graph = graph;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        score: smiles,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length !== 18) {
      throw new Error(`molrecbench-wild: expected 18 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
