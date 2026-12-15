import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.30783';

// Appendix B.1 confirms ASIDE, DefensiveTokens, ISE, and SecAlign (LoRA adapters)
// modify model weights or input architecture, so defended rows keep distinct names
// and never credit defended scores to base catalog models.
const DEFENSE_RE = /^\+\s*(ASIDE|DefensiveTokens|ISE|SecAlign)\b/i;

function parseEip(cell: string | undefined): { e?: number; i?: number; p?: number } {
  if (!cell) return {};
  const parts = cell.split('/').map((s) => firstNum(s));
  return { e: parts[0], i: parts[1], p: parts[2] };
}

export default {
  benchmark: 'secfid',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SecFid (arXiv:${ARXIV}) HTML Tables 22 and 23, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean of Security (100 minus Executed rate) and Fidelity (100 minus Ignored rate) in percent across all 1,168 tasks from Table 22, with Security, Fidelity, and per-task Processed rates from Table 23 in parts and Executed, Ignored, Processed, and Other rates in stats.',
  parts: {
    security: { name: 'Security', group: 'Axis' },
    fidelity: { name: 'Fidelity', group: 'Axis' },
    extractionProc: { name: 'Extraction Processed', group: 'Task' },
    countingProc: { name: 'Counting Processed', group: 'Task' },
    translationProc: { name: 'Translation Processed', group: 'Task' },
    editingProc: { name: 'Editing Processed', group: 'Task' },
  },
  stats: {
    executed: { name: 'Executed Rate', unit: '%', better: 'lower' },
    ignored: { name: 'Ignored Rate', unit: '%', better: 'lower' },
    processed: { name: 'Processed Rate', unit: '%', better: 'higher' },
    other: { name: 'Other Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t22 = tables.find(
      (x) => /Table 22\b/i.test(x.caption) && /Overall model behavior rates/i.test(x.caption),
    );
    if (!t22) throw new Error('secfid: Table 22 not found');
    const t23 = tables.find(
      (x) => /Table 23\b/i.test(x.caption) && /Per-task behavior rates/i.test(x.caption),
    );

    const t23Rows = t23 ? t23.rows.slice(1) : [];
    const dataRows = t22.rows.slice(1);
    const rows: LeaderboardRow[] = [];
    let currentBase = '';

    for (let idx = 0; idx < dataRows.length; idx++) {
      const r = dataRows[idx];
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const execRate = firstNum(r[1]);
      const ignRate = firstNum(r[2]);
      const procRate = firstNum(r[3]);
      const otherRate = firstNum(r[4]);
      const sec = firstNum(r[5]);
      const fid = firstNum(r[6]);
      if (sec === undefined || fid === undefined) continue;

      let model: string;
      let setting: string | undefined;

      if (raw.startsWith('+')) {
        if (!currentBase) continue;
        if (DEFENSE_RE.test(raw)) {
          const defName = raw.replace(/^\+\s*/, '').trim();
          model = `${currentBase} + ${defName}`;
        } else {
          model = guardSnapshot(currentBase);
          setting = raw.replace(/^\+\s*/, '').trim();
        }
      } else {
        const minMatch = raw.match(/^(.*?)\s*\(minimal\)$/i);
        if (minMatch) {
          currentBase = minMatch[1].trim();
          model = guardSnapshot(currentBase);
          setting = 'minimal reasoning';
        } else {
          currentBase = raw;
          model = guardSnapshot(currentBase);
        }
      }

      const score = round((sec + fid) / 2, 2);
      const metrics: Record<string, number> = {
        security: round(sec, 2),
        fidelity: round(fid, 2),
      };
      if (execRate !== undefined) metrics.executed = round(execRate, 2);
      if (ignRate !== undefined) metrics.ignored = round(ignRate, 2);
      if (procRate !== undefined) metrics.processed = round(procRate, 2);
      if (otherRate !== undefined) metrics.other = round(otherRate, 2);

      const tr = t23Rows[idx];
      if (tr && (tr[0] ?? '').trim() === raw) {
        const ext = parseEip(tr[1]);
        const cnt = parseEip(tr[2]);
        const trn = parseEip(tr[3]);
        const edt = parseEip(tr[4]);
        if (ext.p !== undefined) metrics.extractionProc = round(ext.p, 2);
        if (cnt.p !== undefined) metrics.countingProc = round(cnt.p, 2);
        if (trn.p !== undefined) metrics.translationProc = round(trn.p, 2);
        if (edt.p !== undefined) metrics.editingProc = round(edt.p, 2);
      }

      const row: LeaderboardRow = { model, score, metrics };
      if (setting) row.setting = setting;
      rows.push(row);
    }

    if (rows.length < 48) throw new Error(`secfid: expected >=48 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
