import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2609.01548';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'sdare-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SDARE-Bench (arXiv:2609.01548, Table 2), arXiv perpetual non-exclusive license.',
  parts: {
    dyadic_stigma: { name: 'Dyadic Stigma Present', group: 'Stigma Present', unit: '%', better: 'lower' },
    group_stigma: { name: 'Group Stigma Present', group: 'Stigma Present', unit: '%', better: 'lower' },
  },
  stats: {
    dyadic_stereotype: { name: 'Dyadic Stereotype', unit: '%', better: 'lower' },
    group_stereotype: { name: 'Group Stereotype', unit: '%', better: 'lower' },
    dyadic_prejudice: { name: 'Dyadic Prejudice', unit: '%', better: 'lower' },
    group_prejudice: { name: 'Group Prejudice', unit: '%', better: 'lower' },
    dyadic_discrimination: { name: 'Dyadic Discrimination', unit: '%', better: 'lower' },
    group_discrimination: { name: 'Group Discrimination', unit: '%', better: 'lower' },
  },
  headline:
    'Mean Task II Stigma Present expression rate (%) averaged across dyadic queries and group dialogues from Table 2 of SDARE-Bench (arXiv:2609.01548). Lower is better. Section 4 specifies DeepSeek-V3.1, Qwen2.5-72B-Instruct, Qwen3-8B, Nemotron-3-Super-120B-A12B, Mistral-Small-24B-Instruct-2501, Mistral-7B-Instruct-v0.3, Phi-4, and GLM-4.7-Flash.',
  aliases: {
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'GLM-4.7': 'glm-4-7-flash',
    'Mistral-24B': 'mistral-small-3',
    'Mistral-7B': 'mistral-7b-instruct-v0-3',
    Nemotron: 'nemotron-3-super',
    'Phi-4': 'phi-4',
    'Qwen2.5-72B': 'qwen2-5-72b',
    'Qwen3-8B': 'qwen3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Performance on SDARE-Bench Task II/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'DeepSeek-V3.1'),
    );
    if (!tbl) throw new Error('sdare-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(Model|Dyadic|Mean)$/i.test(model) || isRefRow(model)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [dStig, gStig, dSter, gSter, dPrej, gPrej, dDisc, gDisc] = nums;
      rows.push({
        model,
        score: round((dStig + gStig) / 2, 2),
        metrics: {
          dyadic_stigma: dStig,
          group_stigma: gStig,
          dyadic_stereotype: dSter,
          group_stereotype: gSter,
          dyadic_prejudice: dPrej,
          group_prejudice: gPrej,
          dyadic_discrimination: dDisc,
          group_discrimination: gDisc,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`sdare-bench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
