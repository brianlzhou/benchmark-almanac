import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.17701';

const MODEL_MAP: Record<string, string> = {
  'Qwen-3 (8B)': 'Qwen3-8B',
  'Qwen-3 (32B)': 'Qwen3-32B',
  'Qwen-3 (235B)': 'Qwen3-235B-A22B (snapshot unspecified)',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'DeepSeek-R1': 'DeepSeek-R1',
  'GPT-5.1': 'GPT-5.1',
};

export default {
  benchmark: 'proevent',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ProEvent (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline:
    'Multi-step Timetable Success Rate (TSR, %) from Table 1, with Event Success Rate and single-step precision and recall in parts and response timing error rates (FDR and MNR) in stats.',
  parts: {
    eventSuccess: { name: 'Event Success Rate (ESR)', group: 'Multi-Step' },
    overallRecall: { name: 'Overall Single-Step Recall', group: 'Single-Step' },
    overallPrecision: { name: 'Overall Single-Step Precision', group: 'Single-Step' },
    insertRecall: { name: 'Insert Recall', group: 'Operation Recall' },
    updateRecall: { name: 'Update Recall', group: 'Operation Recall' },
    deleteRecall: { name: 'Delete Recall', group: 'Operation Recall' },
    insertPrecision: { name: 'Insert Precision', group: 'Operation Precision' },
    updatePrecision: { name: 'Update Precision', group: 'Operation Precision' },
    deletePrecision: { name: 'Delete Precision', group: 'Operation Precision' },
  },
  stats: {
    fdr: { name: 'False Disturbance Rate (FDR)', unit: '%', better: 'lower' },
    mnr: { name: 'Missed Need Rate (MNR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1:/i.test(x.caption) && /ProEvent/i.test(x.caption),
    );
    if (!t) throw new Error('proevent: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Human Performance/i.test(raw)) continue;

      const fdr = firstNum(r[1]);
      const mnr = firstNum(r[2]);
      const insertRecall = firstNum(r[3]);
      const insertPrecision = firstNum(r[4]);
      const updateRecall = firstNum(r[5]);
      const updatePrecision = firstNum(r[6]);
      const deleteRecall = firstNum(r[7]);
      const deletePrecision = firstNum(r[8]);
      const overallRecall = firstNum(r[9]);
      const overallPrecision = firstNum(r[10]);
      const eventSuccess = firstNum(r[11]);
      const tableSuccess = firstNum(r[12]);
      if (tableSuccess === undefined) continue;

      let modelRaw = raw;
      let setting: string | undefined;
      const pipeM = raw.match(/^(Proactive|ProCoT)\s*\(([^)]+)\)$/i);
      if (pipeM) {
        setting = pipeM[1];
        modelRaw = pipeM[2].trim();
        if (/^Deepseek-V3\.2$/i.test(modelRaw)) modelRaw = 'DeepSeek-V3.2';
      }

      const metrics: Record<string, number> = {};
      if (fdr !== undefined) metrics.fdr = round(fdr, 1);
      if (mnr !== undefined) metrics.mnr = round(mnr, 1);
      if (insertRecall !== undefined) metrics.insertRecall = round(insertRecall, 1);
      if (insertPrecision !== undefined) metrics.insertPrecision = round(insertPrecision, 1);
      if (updateRecall !== undefined) metrics.updateRecall = round(updateRecall, 1);
      if (updatePrecision !== undefined) metrics.updatePrecision = round(updatePrecision, 1);
      if (deleteRecall !== undefined) metrics.deleteRecall = round(deleteRecall, 1);
      if (deletePrecision !== undefined) metrics.deletePrecision = round(deletePrecision, 1);
      if (overallRecall !== undefined) metrics.overallRecall = round(overallRecall, 1);
      if (overallPrecision !== undefined) metrics.overallPrecision = round(overallPrecision, 1);
      if (eventSuccess !== undefined) metrics.eventSuccess = round(eventSuccess, 1);

      rows.push({
        model: guardSnapshot(MODEL_MAP[modelRaw] ?? modelRaw),
        ...(setting ? { setting } : {}),
        score: round(tableSuccess, 1),
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`proevent: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
