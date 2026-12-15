import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  cleanLtxCell,
  cleanLtxCellKeepMarks,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.18876';

function parseFlattenedLtxFigures(html: string): { caption: string; rows: string[][] }[] {
  const out: { caption: string; rows: string[][] }[] = [];
  const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = figRe.exec(html))) {
    const fg = fm[1];
    const capM = fg.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const caption = capM ? cleanLtxCell(capM[1]) : '';
    const mainStart = fg.search(/<table\b/i);
    if (mainStart < 0) continue;
    let inner = fg.slice(mainStart + 6);
    while (/<table\b(?:(?!<table\b)[\s\S])*?<\/table>/i.test(inner)) {
      inner = inner.replace(/<table\b(?:(?!<table\b)[\s\S])*?<\/table>/gi, (m) => ` ${cleanLtxCell(m)} `);
    }
    const trs = [...(`<table${inner}`).matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    const rows: string[][] = [];
    for (const tr of trs) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanLtxCellKeepMarks(c[1]));
      if (cells.some(Boolean)) rows.push(cells);
    }
    if (rows.length >= 2) out.push({ caption, rows });
  }
  return out;
}

const VQA_PARTS = [
  ['color', 'Color'],
  ['shape', 'Shape'],
  ['texture', 'Texture'],
  ['material', 'Material'],
  ['position', 'Position'],
  ['nonEntity', 'Non-Entity'],
  ['relation', 'Relation'],
] as const;

export default {
  benchmark: 'gar-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GAR-Bench in Grasp Any Region (arXiv:${ARXIV}) HTML Tables 1 and 2, licensed under CC BY 4.0.`,
  headline: 'GAR-Bench-VQA overall accuracy (%) across 424 region perception and multi-region reasoning questions from Table 1, with per-subtask VQA accuracies and GAR-Bench-Cap localized relational captioning scores from Table 2 in parts.',
  parts: {
    ...Object.fromEntries(VQA_PARTS.map(([k, name]) => [k, { name, group: 'GAR-Bench-VQA' }])),
    capOverall: { name: 'Captioning Overall', group: 'GAR-Bench-Cap' },
    capSimple: { name: 'Captioning Simple', group: 'GAR-Bench-Cap' },
    capDetailed: { name: 'Captioning Detailed', group: 'GAR-Bench-Cap' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = parseFlattenedLtxFigures(html);
    const t1 = figs.find((x) => /Table 1\b/i.test(x.caption) && /GAR-Bench-VQA/i.test(x.caption));
    const t2 = figs.find((x) => /Table 2\b/i.test(x.caption) && /GAR-Bench-Cap/i.test(x.caption));
    if (!t1 || !t2) throw new Error('gar-bench: Tables 1 or 2 not found');

    const capByModel = new Map<string, { overall?: number; simple?: number; detailed?: number }>();
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').replace(/[†‡*]+/g, '').trim();
      if (!raw || isRefRow(raw) || /MLLMs$/i.test(raw)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      capByModel.set(raw.toLowerCase(), {
        overall: round(ov, 1),
        simple: firstNum(r[2]) !== undefined ? round(firstNum(r[2])!, 1) : undefined,
        detailed: firstNum(r[3]) !== undefined ? round(firstNum(r[3])!, 1) : undefined,
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const rawCell = (r[0] ?? '').trim();
      if (!rawCell || isRefRow(rawCell) || /MLLMs$/i.test(rawCell)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;

      const isThinking = /†/.test(rawCell);
      const cleanName = rawCell.replace(/[†‡*]+/g, '').trim();

      const metrics: Record<string, number> = {};
      VQA_PARTS.forEach(([key], idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) metrics[key] = round(v, 1);
      });
      const cap = capByModel.get(cleanName.toLowerCase());
      if (cap?.overall !== undefined) metrics.capOverall = cap.overall;
      if (cap?.simple !== undefined) metrics.capSimple = cap.simple;
      if (cap?.detailed !== undefined) metrics.capDetailed = cap.detailed;

      const row: LeaderboardRow = {
        model: guardSnapshot(cleanName),
        score: round(overall, 1),
        metrics,
      };
      if (isThinking) row.setting = 'Thinking';
      rows.push(row);
    }

    if (rows.length < 16) throw new Error(`gar-bench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
