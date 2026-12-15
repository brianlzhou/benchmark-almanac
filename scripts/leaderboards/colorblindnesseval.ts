import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.19070';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  if (/^GPT-4o-mini$/i.test(s)) return guardSnapshot('GPT-4o-mini');
  if (/^Claude3\.5-Sonnet$/i.test(s)) return guardSnapshot('Claude 3.5 Sonnet');
  if (/^Claude3-Haiku$/i.test(s)) return 'Claude 3 Haiku';
  if (/^Qwen2-VL-Instruct-2B$/i.test(s)) return 'Qwen2-VL-2B-Instruct';
  if (/^Qwen2-VL-Instruct-7B$/i.test(s)) return 'Qwen2-VL-7B-Instruct';
  if (/^Qwen2-VL-Instruct-72B$/i.test(s)) return 'Qwen2-VL-72B-Instruct';
  if (/^Llama3\.2-Vision-Instruct-11B$/i.test(s)) return 'Llama-3.2-11B-Vision-Instruct';
  if (/^Llama3\.2-Vision-Instruct-90B$/i.test(s)) return 'Llama-3.2-90B-Vision-Instruct';
  return s;
}

export default {
  benchmark: 'colorblindnesseval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ColorBlindnessEval (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    ynCorrect: { name: 'Y/N (Correct Number)', group: 'Binary Verification', unit: '%', better: 'higher' },
    ynIncorrect: { name: 'Y/N (Incorrect Number)', group: 'Binary Verification', unit: '%', better: 'higher' },
  },
  stats: {
    openClear: { name: 'Open-clear Control Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Open-ended number recognition accuracy (%) on 500 Ishihara color-blindness plates (scaled from 0 to 1 proportions) in Table 1 of ColorBlindnessEval (arXiv:2509.19070), with Yes/No verification accuracy in parts and clear-image control accuracy in stats. Undated GPT-4o, GPT-4o-mini, and Claude 3.5 Sonnet checkpoints are guarded.',
  aliases: {
    'Claude 3 Haiku': 'claude-3-haiku',
    'Qwen2-VL-2B-Instruct': 'qwen2-vl-2b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Llama-3.2-11B-Vision-Instruct': 'llama-3-2-11b',
    'Llama-3.2-90B-Vision-Instruct': 'llama-3-2-90b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && /Open Prompt/i.test(tbl.caption),
    );
    if (!t) throw new Error('colorblindnesseval: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 5) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 5).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: round(v[2] * 100, 1),
        metrics: {
          ynCorrect: round(v[0] * 100, 1),
          ynIncorrect: round(v[1] * 100, 1),
          openClear: round(v[3] * 100, 1),
        },
      });
    }
    if (rows.length !== 9) throw new Error(`colorblindnesseval: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
