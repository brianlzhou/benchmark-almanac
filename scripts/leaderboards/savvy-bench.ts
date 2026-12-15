import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseAllHtmlTables } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2506.05414';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'savvy-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from SAVVY-Bench (arXiv:2506.05414, Table 2).',
  parts: {
    egoDir: { name: 'Egocentric Direction', group: 'Egocentric', unit: '%', better: 'higher' },
    egoDist: { name: 'Egocentric Distance', group: 'Egocentric', unit: '%', better: 'higher' },
    alloDir: { name: 'Allocentric Direction', group: 'Allocentric', unit: '%', better: 'higher' },
    alloDist: { name: 'Allocentric Distance', group: 'Allocentric', unit: '%', better: 'higher' },
  },
  headline:
    'Overall 3D audio-visual spatial reasoning accuracy (%) across egocentric and allocentric direction and distance QA tasks in Table 2 of SAVVY-Bench (arXiv:2506.05414), with per-task splits in parts. Higher is better. Chance-Level and Human-Level rows are excluded, and undated Gemini 2.5 Flash and Gemini 2.5 Pro snapshots are guarded.',
  aliases: {
    'VideoLLaMA2-7B': 'videollama2-7b',
    'MiniCPM-o 2.6': 'minicpm-o-2-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseAllHtmlTables(html);
    const tbl = tables.find(
      (t) => t.rows.length >= 10 && /Egocentric/i.test(t.rows[0]?.join(' ') ?? '') && /overall/i.test(t.rows[1]?.join(' ') ?? ''),
    );
    if (!tbl) throw new Error('savvy-bench: main Egocentric/Allocentric results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /chance-level|human-level/i.test(raw)) continue;
      const egoDir = firstNum(r[1]);
      const egoDist = firstNum(r[2]);
      const alloDir = firstNum(r[3]);
      const alloDist = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined || egoDir === undefined || egoDist === undefined || alloDir === undefined || alloDist === undefined) {
        continue;
      }
      rows.push({
        model: guardSnapshot(raw),
        score: overall,
        metrics: { egoDir, egoDist, alloDir, alloDist },
      });
    }
    if (rows.length !== 9) throw new Error(`savvy-bench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
