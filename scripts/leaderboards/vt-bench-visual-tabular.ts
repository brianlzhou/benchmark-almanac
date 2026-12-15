import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function normalizeName(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/^Gemini-3-\s*Flash-Pre\.?$/i, 'Gemini-3-Flash-Preview')
    .replace(/^Qwen3-VL-8B\s+Instruct$/i, 'Qwen3-VL-8B-Instruct')
    .replace(/^Qwen3-VL-8B\s+Thinking$/i, 'Qwen3-VL-8B-Thinking')
    .replace(/^GLM-4\.1V-9B\s+Thinking$/i, 'GLM-4.1V-9B-Thinking')
    .replace(/^Llama-3\.2-11B\s+Vision-Instruct$/i, 'Llama-3.2-11B-Vision-Instruct')
    .trim();
}

const board: Leaderboard = {
  benchmark: 'vt-bench-visual-tabular',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.08146',
  feed: 'https://arxiv.org/html/2605.08146',
  terms: 'Table 2(b) from the VT-Bench paper (arXiv:2605.08146, CC BY 4.0).',
  headline: 'Plain mean generative reasoning accuracy (scaled to percentage) across DVM-Car QA, MMQA, and EHRXQA Full.',
  parts: {
    dvmCarQa: 'DVM-Car QA Average',
    mmqa: 'MMQA Average',
    ehrxqaFull: 'EHRXQA Full',
  },
  stats: {
    ehrxqaStage1: { name: 'EHRXQA Stage 1', unit: '%', better: 'higher' },
    ehrxqaStage2: { name: 'EHRXQA Stage 2', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.08146');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Generative reasoning result/i.test(t.caption));
    if (!tbl) throw new Error('VT-Bench Table 2(b) not found');
    const modelRow = tbl.rows[1] ?? [];
    let dvmRow: string[] | undefined;
    let mmqaRow: string[] | undefined;
    let ehrFullRow: string[] | undefined;
    let ehrS1Row: string[] | undefined;
    let ehrS2Row: string[] | undefined;
    let section = '';
    for (const r of tbl.rows.slice(2)) {
      const k = (r[0] ?? '').trim();
      if (/^DVM-Car QA/i.test(k)) { section = 'dvm'; continue; }
      if (/^MMQA$/i.test(k)) { section = 'mmqa'; continue; }
      if (/^EHRXQA$/i.test(k)) { section = 'ehr'; continue; }
      if (/^Average Accuracy$/i.test(k)) {
        if (section === 'dvm') dvmRow = r;
        else if (section === 'mmqa') mmqaRow = r;
      } else if (/^FULL$/i.test(k)) {
        ehrFullRow = r;
      } else if (/^STAGE\s*1$/i.test(k)) {
        ehrS1Row = r;
      } else if (/^STAGE\s*2$/i.test(k)) {
        ehrS2Row = r;
      }
    }
    if (!dvmRow || !mmqaRow || !ehrFullRow) throw new Error('VT-Bench generative summary rows not found');

    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < modelRow.length; c++) {
      const raw = (modelRow[c] ?? '').trim();
      if (!raw) continue;
      const dvm = firstNum(dvmRow[c]);
      const mmqa = firstNum(mmqaRow[c]);
      const ehrFull = firstNum(ehrFullRow[c]);
      if (dvm === undefined || mmqa === undefined || ehrFull === undefined) continue;
      const ehrS1 = firstNum(ehrS1Row?.[c]);
      const ehrS2 = firstNum(ehrS2Row?.[c]);
      const score = round(((dvm + mmqa + ehrFull) / 3) * 100, 2);
      rows.push({
        model: guardSnapshot(normalizeName(raw)),
        score,
        metrics: {
          dvmCarQa: round(dvm * 100, 2),
          mmqa: round(mmqa * 100, 2),
          ehrxqaFull: round(ehrFull * 100, 2),
          ...(ehrS1 !== undefined ? { ehrxqaStage1: round(ehrS1 * 100, 2) } : {}),
          ...(ehrS2 !== undefined ? { ehrxqaStage2: round(ehrS2 * 100, 2) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
