import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.01424';

function parseSplitNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  return firstNum(raw.replace(/(\d)\s+(\d)/g, '$1$2'));
}

export default {
  benchmark: 'virectify',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ViRectify (arXiv:${ARXIV}, CC BY-SA 4.0) HTML Table 2.`,
  headline: 'ViRectify overall step-wise Error Identification Accuracy (Total Acc_i, %) from Table 2 across Dynamic Perception, Scientific Reasoning, and Embodied Decision domains, with total temporal IoU and Rationale Accuracy (Acc_r) in stats.',
  parts: {
    dynamicPerception: 'Dynamic Perception Acc_i',
    scientificReasoning: 'Scientific Reasoning Acc_i',
    embodiedDecision: 'Embodied Decision Acc_i',
  },
  stats: {
    totalIou: { name: 'Total Temporal IoU', unit: '%', better: 'higher' },
    totalAccR: { name: 'Total Rationale Accuracy (Acc_r)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find((x) => /Table 2\b/i.test(x.caption) && /ViRectify benchmark/i.test(x.caption));
    if (!t) throw new Error('virectify: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source Models$/i.test(heading)) open = true;
        else if (/^Proprietary Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary Models|Open-Source Models)$/i.test(raw)) continue;
      if (/^Ours\s+w\/o\b/i.test(raw)) continue;
      const totAccI = parseSplitNum(r[10]);
      if (totAccI === undefined) continue;

      let model: string;
      if (/^Ours$/i.test(raw)) {
        model = 'ViRectify (Ours)';
      } else if (/[†‡⋆∗*]/.test(raw)) {
        const base = raw.replace(/\s*[†‡⋆∗*]+/g, '').trim();
        model = `${base} (ViRectify fine-tuned)`;
      } else {
        model = guardSnapshot(raw);
      }

      const metrics: Record<string, number> = {};
      const dp = parseSplitNum(r[1]); if (dp !== undefined) metrics.dynamicPerception = round(dp, 2);
      const sr = parseSplitNum(r[4]); if (sr !== undefined) metrics.scientificReasoning = round(sr, 2);
      const ed = parseSplitNum(r[7]); if (ed !== undefined) metrics.embodiedDecision = round(ed, 2);
      const iou = parseSplitNum(r[11]); if (iou !== undefined) metrics.totalIou = round(iou, 2);
      const accR = parseSplitNum(r[12]); if (accR !== undefined) metrics.totalAccR = round(accR, 2);
      rows.push({
        ...(open !== undefined && !/[†‡⋆∗*]/.test(raw) && !/^Ours\b/i.test(raw) ? { open } : {}),
        model,
        score: round(totAccI, 2),
        metrics,
      });
    }
    if (rows.length !== 19) throw new Error(`virectify: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
