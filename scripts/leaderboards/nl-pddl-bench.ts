import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.29700';

const BASE_MODEL_MAP: Record<string, string> = {
  'Llama3.1-8B': 'Llama-3.1-8B',
  'Qwen3-8B': 'Qwen3-8B',
  'DeepSeek-R1-7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'GPT-OSS-20B': 'gpt-oss-20b',
};

export default {
  benchmark: 'nl-pddl-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from NL-PDDL-Bench (arXiv:${ARXIV}) HTML Table III under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Planner Success Rate (PSR, %) on 1,000 natural-language-to-PDDL formalization instances from Table III, with Syntax Validity Rate (SVR), Task Similarity Rate (TSR), and Consistency Rate (CR) in stats.',
  aliases: {
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Qwen3-8B': 'qwen3-8b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'gpt-oss-20b': 'gpt-oss-20b',
  },
  stats: {
    svr: { name: 'Syntax Validity Rate (SVR)', unit: '%', better: 'higher' },
    tsr: { name: 'Task Similarity Rate (TSR)', unit: '%', better: 'higher' },
    cr: { name: 'Consistency Rate (CR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /TABLE III\b/i.test(x.caption) && /NL-PDDL-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('nl-pddl-bench: Table III not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawModel = (r[0] ?? '').trim();
      const rawSetting = (r[1] ?? '').trim();
      if (!rawModel || !rawSetting || isRefRow(rawModel)) continue;
      const psr = firstNum(r[3]);
      if (psr === undefined) continue;

      const base = BASE_MODEL_MAP[rawModel] ?? rawModel;
      const metrics: Record<string, number> = {};
      const svr = firstNum(r[2]);
      const tsr = firstNum(r[4]);
      const cr = firstNum(r[5]);
      if (svr !== undefined) metrics.svr = round(svr, 1);
      if (tsr !== undefined) metrics.tsr = round(tsr, 1);
      if (cr !== undefined) metrics.cr = round(cr, 1);

      // Keep task-specific SFT and PITL fine-tunes distinct so they never credit base models.
      if (/^Baseline$/i.test(rawSetting)) {
        rows.push({
          model: base,
          setting: 'Baseline',
          score: round(psr, 1),
          metrics,
        });
      } else {
        rows.push({
          model: `${base} (NL-PDDL ${rawSetting})`,
          score: round(psr, 1),
          metrics,
        });
      }
    }

    if (rows.length < 12) throw new Error(`nl-pddl-bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
