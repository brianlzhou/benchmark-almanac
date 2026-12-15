import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2602.02690';

export default {
  benchmark: 'live-kbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Live-KBench (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  reference: ['mini-SWE-agent'],
  parts: {
    crr: { name: 'Crash Reproduction Rate (CRR)', group: 'Stages', unit: '%', better: 'higher' },
    fileLocIou: { name: 'File Localization IoU', group: 'Localization', unit: '%', better: 'higher' },
    funcLocIou: { name: 'Function Localization IoU', group: 'Localization', unit: '%', better: 'higher' },
  },
  headline:
    'End-to-End Patch Resolution rate (EPR, %) on Live-KBench Linux kernel bugs under mini-SWE-agent with a $5.6 per-instance budget in Table 3 of arXiv:2602.02690, with Crash Reproduction Rate (CRR) and file and function localization IoU in parts. Higher is better.',
  aliases: {
    'Gemini 3 Flash': 'gemini-3-flash',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Claude Opus 4.5': 'claude-opus-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) =>
        tbl.rows.some((r) => /File Loc\. IoU/i.test(r.join(' '))) &&
        tbl.rows.some((r) => /Gemini 3/i.test(r.join(' '))),
    );
    if (!t || t.rows.length < 6) throw new Error('live-kbench: Table 3 not found');

    const models = [
      cleanLtxCell(`${t.rows[0][1] ?? ''} ${t.rows[1][1] ?? ''}`),
      cleanLtxCell(`${t.rows[0][2] ?? ''} ${t.rows[1][2] ?? ''}`),
      cleanLtxCell(`${t.rows[0][3] ?? ''} ${t.rows[1][3] ?? ''}`),
    ];
    const findRow = (re: RegExp) => t.rows.find((r) => re.test(cleanLtxCell(r[0] ?? '')));
    const crrRow = findRow(/^CRR/i);
    const eprRow = findRow(/^EPR/i);
    const fileRow = findRow(/^File Loc\./i);
    const funcRow = findRow(/^Func\. Loc\./i);
    if (!crrRow || !eprRow || !fileRow || !funcRow) throw new Error('live-kbench: missing metric rows in Table 3');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 3; i++) {
      const epr = firstNum(eprRow[i + 1]);
      const crr = firstNum(crrRow[i + 1]);
      const fileLocIou = firstNum(fileRow[i + 1]);
      const funcLocIou = firstNum(funcRow[i + 1]);
      if (epr === undefined || crr === undefined || fileLocIou === undefined || funcLocIou === undefined) {
        throw new Error(`live-kbench: missing numeric cell for ${models[i]}`);
      }
      rows.push({
        model: models[i],
        harness: 'mini-SWE-agent',
        score: epr,
        metrics: { crr, fileLocIou, funcLocIou },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
