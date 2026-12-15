import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.10755';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Claude-Haiku-4.5': 'claude-haiku-4-5',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  'Gemini-3-Flash-Preview': 'gemini-3-flash',
  'GLM-4.6v': 'glm-4-6v',
  'Qwen3-VL-235B-Instruct': 'qwen3-vl-235b-a22b-instruct',
  'Qwen3-VL-30B-Instruct': 'qwen3-vl-30b-a3b-instruct',
  'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
};

export default {
  benchmark: 'mmrarebench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MMRareBench (arXiv:2604.10755, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    t1_diag: { name: 'Track 1 Diagnosis Score', group: 'Tracks', unit: '%', better: 'higher' },
    t2_treat: { name: 'Track 2 Treatment Score', group: 'Tracks', unit: '%', better: 'higher' },
    t3_cross: { name: 'Track 3 Cross-Modal Score', group: 'Tracks', unit: '%', better: 'higher' },
    t4_exam: { name: 'Track 4 Examination Score', group: 'Tracks', unit: '%', better: 'higher' },
  },
  stats: {
    t1_f1: { name: 'Track 1 Diagnosis Token F1', unit: '%', better: 'higher' },
  },
  headline:
    'Mean model-graded score (0 to 100 scale, %) averaged across all four MMRareBench clinical tracks (Diagnosis, Treatment, Cross-Modal, Examination) from Tables 2 and 3 of arXiv:2604.10755. Higher is better. Undated GPT-4o, Gemini-2.5-Flash, and Gemini-2.5-Pro snapshots remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (t) =>
        /Table 2:\s*Performance of closed-source MLLMs on MMRareBench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5'),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3:\s*Performance of open-source MLLMs on MMRareBench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'Qwen3-VL-235B-Instruct'),
    );
    if (!t2 || !t3) throw new Error('mmrarebench: Tables 2/3 not found');

    const rows: LeaderboardRow[] = [];
    for (const tbl of [t2, t3]) {
      for (const r of tbl.rows) {
        const raw = (r[0] ?? '').trim();
        if (
          !raw ||
          /^(Model|General-purpose|Medical-domain|Medical unified|T1 Diag)/i.test(raw) ||
          isRefRow(raw)
        ) {
          continue;
        }
        const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
        if (nums.length < 5) continue;
        const [t1Score, t1F1, t2Score, t3Score, t4Score] = nums;
        const model = KNOWN[raw] ? raw : guardSnapshot(raw);
        rows.push({
          model,
          score: round((t1Score + t2Score + t3Score + t4Score) / 4, 2),
          metrics: {
            t1_diag: t1Score,
            t2_treat: t2Score,
            t3_cross: t3Score,
            t4_exam: t4Score,
            t1_f1: t1F1,
          },
        });
      }
    }
    if (rows.length !== 23) throw new Error(`mmrarebench: expected 23 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
