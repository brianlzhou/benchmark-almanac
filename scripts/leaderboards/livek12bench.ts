import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.26781';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Claude-opus-4.6': 'claude-opus-4-6',
  'Gemini-3-pro': 'gemini-3-pro',
  'GPT-5': 'gpt-5',
  'Claude-sonnet-4.6': 'claude-sonnet-4-6',
  'Gemini-3-flash': 'gemini-3-flash',
  'GPT-5-mini': 'gpt-5-mini',
  'GLM-5': 'glm-5',
  'Kimi-k2.5': 'kimi-k2-5',
  'GPT-4o 24-11': 'gpt-4o-nov-2024',
};

export default {
  benchmark: 'livek12bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from LiveK12Bench (arXiv:2605.26781, Table 3), arXiv perpetual non-exclusive license.',
  parts: {
    math: { name: 'Mathematics Accuracy', group: 'Subjects', unit: '%', better: 'higher' },
    physics: { name: 'Physics Accuracy', group: 'Subjects', unit: '%', better: 'higher' },
    chemistry: { name: 'Chemistry Accuracy', group: 'Subjects', unit: '%', better: 'higher' },
    biology: { name: 'Biology Accuracy', group: 'Subjects', unit: '%', better: 'higher' },
  },
  stats: {
    mean_oes: { name: 'Mean Overall Exam Score (OES)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean exam accuracy (%) averaged across Mathematics, Physics, Chemistry, and Biology on the 2026-03 split of LiveK12Bench from Table 3 of arXiv:2605.26781. Higher is better. Table 3 specifies release tag 24-11 for GPT-4o (gpt-4o-nov-2024). Qwen3-VL rows without explicit Instruct/Thinking tags remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Main results on disciplinary performance/i.test(t.caption) &&
        t.rows.some((r) => /Claude-opus-4\.6/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('livek12bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^(Models|Acc)$/i.test(raw) || isRefRow(raw)) continue;
      // Each of 4 subjects has 4 cells: Acc, ARL (may be '-'), PES, OES
      const cells = r.slice(1);
      if (cells.length < 16) continue;
      const mAcc = firstNum(cells[0]);
      const mOes = firstNum(cells[3]);
      const pAcc = firstNum(cells[4]);
      const pOes = firstNum(cells[7]);
      const cAcc = firstNum(cells[8]);
      const cOes = firstNum(cells[11]);
      const bAcc = firstNum(cells[12]);
      const bOes = firstNum(cells[15]);
      if (
        mAcc === undefined ||
        pAcc === undefined ||
        cAcc === undefined ||
        bAcc === undefined ||
        mOes === undefined ||
        pOes === undefined ||
        cOes === undefined ||
        bOes === undefined
      ) {
        continue;
      }

      let model = raw.replace(/\s+\d{2}-\d{2}$/, '').trim();
      if (/^GPT-4o\s+24-11$/i.test(raw)) {
        model = 'GPT-4o 24-11';
      } else if (/^Qwen3-VL-/i.test(model)) {
        model = `${model} (variant unspecified)`;
      }

      rows.push({
        model,
        score: round((mAcc + pAcc + cAcc + bAcc) / 4, 2),
        metrics: {
          math: mAcc,
          physics: pAcc,
          chemistry: cAcc,
          biology: bAcc,
          mean_oes: round((mOes + pOes + cOes + bOes) / 4, 2),
        },
      });
    }
    if (rows.length !== 12) throw new Error(`livek12bench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
