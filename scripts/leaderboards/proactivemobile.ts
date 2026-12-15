import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.21858';

const board: Leaderboard = {
  benchmark: 'proactivemobile',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2602.21858)',
  headline: 'Overall exact function-sequence Success Rate (%) across all ProactiveMobile test scenarios (Table 3)',
  parts: {
    avgMultimodalSr: { name: 'Multimodal SR', group: 'Modality', unit: '%', better: 'higher' },
    avgTextSr: { name: 'Text SR', group: 'Modality', unit: '%', better: 'higher' },
    l1AllSr: { name: 'L1 All SR', group: 'Difficulty', unit: '%', better: 'higher' },
    l2AllSr: { name: 'L2 All SR', group: 'Difficulty', unit: '%', better: 'higher' },
    l3AllSr: { name: 'L3 All SR', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  stats: {
    noTrajMultiSR: { name: 'Multimodal SR without trajectories', unit: '%', better: 'higher' },
    noTrajMultiFTR: { name: 'Multimodal FTR without trajectories', unit: '%', better: 'lower' },
    noTrajTextSR: { name: 'Text SR without trajectories', unit: '%', better: 'higher' },
    noTrajTextFTR: { name: 'Text FTR without trajectories', unit: '%', better: 'lower' },
    noTrajAllSR: { name: 'All SR without trajectories', unit: '%', better: 'higher' },
    noTrajAllFTR: { name: 'All FTR without trajectories', unit: '%', better: 'lower' },
    avgAllFtr: { name: 'False Trigger Rate', unit: '%', better: 'lower' },
    avgMultimodalFtr: { name: 'Multimodal FTR', unit: '%', better: 'lower' },
    avgTextFtr: { name: 'Text FTR', unit: '%', better: 'lower' },
  },
  aliases: {
    'GPT-5': 'gpt-5',
    'o1': 'o1',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'MiMo-VL-7B-SFT-2508': 'mimo-vl-7b-sft-2508',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table 3:/i.test(t.caption) && /ProactiveMobile/i.test(t.caption));
    if (!tbl) throw new Error('ProactiveMobile Table 3 not found');

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    let block = 0; // 1 = L1 & L2, 2 = L3 & Avg
    for (const r of tbl.rows) {
      const c0 = r[0]?.trim() ?? '';
      if (/^Model$/i.test(c0)) {
        block++;
        continue;
      }
      if (!c0 || /^(Multimodal|SR)$/i.test(c0) || firstNum(r[1]) === undefined) continue;

      // Preserve +Proactive fine-tuned models distinctly in others
      const model = /\+Proactive/i.test(c0) ? c0 : guardSnapshot(c0);
      if (!byModel.has(model)) byModel.set(model, { metrics: {} });
      const entry = byModel.get(model)!;

      if (block === 1) {
        const l1All = firstNum(r[5]);
        const l2All = firstNum(r[11]);
        if (l1All !== undefined) entry.metrics.l1AllSr = l1All;
        if (l2All !== undefined) entry.metrics.l2AllSr = l2All;
      } else if (block === 2) {
        const l3All = firstNum(r[5]);
        const avgMmSr = firstNum(r[7]);
        const avgMmFtr = firstNum(r[8]);
        const avgTxtSr = firstNum(r[9]);
        const avgTxtFtr = firstNum(r[10]);
        const avgAllSr = firstNum(r[11]);
        const avgAllFtr = firstNum(r[12]);
        if (l3All !== undefined) entry.metrics.l3AllSr = l3All;
        if (avgMmSr !== undefined) entry.metrics.avgMultimodalSr = avgMmSr;
        if (avgTxtSr !== undefined) entry.metrics.avgTextSr = avgTxtSr;
        if (avgAllFtr !== undefined) entry.metrics.avgAllFtr = avgAllFtr;
        if (avgMmFtr !== undefined) entry.metrics.avgMultimodalFtr = avgMmFtr;
        if (avgTxtFtr !== undefined) entry.metrics.avgTextFtr = avgTxtFtr;
        if (avgAllSr !== undefined) entry.score = avgAllSr;
      }
    }

    const ablation = tables.find((t) => /^Table 7: Ablation study/.test(t.caption) &&
      t.rows[0]?.join('|') === 'Input|Model|Multimodal||Text||All|' && t.rows[1]?.join('|') === 'Input|Model|SR|FTR|SR|FTR|SR|FTR');
    const measures = ['noTrajMultiSR', 'noTrajMultiFTR', 'noTrajTextSR', 'noTrajTextFTR', 'noTrajAllSR', 'noTrajAllFTR'];
    for (const r of ablation?.rows ?? []) {
      if (r[0] !== 'w/o Trajectories' || !r[1]) continue;
      const entry = byModel.get(/\+Proactive/i.test(r[1]) ? r[1] : guardSnapshot(r[1]));
      if (!entry) continue;
      measures.forEach((key, c) => {
        if (/^\d+(?:\.\d+)?$/.test(r[c + 2])) entry.metrics[key] = Number(r[c + 2]);
      });
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, { score, metrics }] of byModel) {
      if (score === undefined) continue;
      rows.push({ model, score, metrics });
    }
    return rows;
  },
};

export default board;
