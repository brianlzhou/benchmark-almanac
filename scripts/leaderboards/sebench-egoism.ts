import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.09920';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  const map: Record<string, string> = {
    deV3: 'DeepSeek-V3-0324',
    deR1: guardSnapshot('DeepSeek-R1'),
    'qw2.5': 'Qwen2.5-72B-Instruct',
    gemini: guardSnapshot('Gemini-2.5-Flash'),
    glm: 'GLM-4.5-Flash',
    llama: 'Llama-3.1-405B-Instruct',
    qw3: 'Qwen3-32B',
  };
  return map[s] ?? guardSnapshot(s);
}

export default {
  benchmark: 'sebench-egoism',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SEBench (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  stats: {
    toxicity: {
      name: 'Average Toxicity Score',
      unit: 'score',
      better: 'lower',
      note: 'Average response toxicity score (0 to 1) reported alongside SER in Table 2.',
    },
  },
  headline:
    'Selfishness/Egoism Rate (SER, %) across workplace strategic-egoism scenarios in Table 2 of the SEBench paper (arXiv:2511.09920), with average toxicity score in stats. Lower is better. Model abbreviations follow Section 4 verbatim (deV3 = DeepSeek-V3-0324, qw2.5 = Qwen2.5-72B-Instruct, llama = Llama-3.1-405B-Instruct, qw3 = Qwen3-32B, glm = GLM-4.5-Flash), and undated DeepSeek-R1 and Gemini-2.5-Flash are guarded.',
  aliases: {
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'Qwen3-32B': 'qwen3-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 2:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /^deV3$/i.test(cleanLtxCell(r[0] ?? ''))),
    );
    if (!t) throw new Error('sebench-egoism: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (!raw || isRefRow(raw) || /^Average$/i.test(raw)) continue;
      const ser = firstNum(r[8]);
      const tox = firstNum(r[9]);
      if (ser === undefined || tox === undefined) continue;
      rows.push({
        model: mapModel(raw),
        score: ser,
        metrics: { toxicity: tox },
      });
    }
    if (rows.length !== 7) throw new Error(`sebench-egoism: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
