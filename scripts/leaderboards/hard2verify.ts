import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.13744';

// Exact checkpoint explicitly listed in Appendix E; Section 4.2 states all Qwen3 models run with thinking on.
const MODEL_MAP: Record<string, string> = {
  'Kimi K2': 'Kimi-K2-Instruct-0905',
  'ByteDance Seed-OSS-36B': 'Seed-OSS-36B-Instruct',
};

export default {
  benchmark: 'hard2verify',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Hard2Verify (arXiv:${ARXIV}) HTML Tables 3 and 5, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean Balanced Accuracy (%) across all three Hard2Verify verification tasks (Step-Level, Response-Level, and ErrorID) from Table 5, with per-task Balanced Accuracy in parts and per-task Balanced F1 scores in stats.',
  parts: {
    stepLevel: { name: 'Step-Level Balanced Accuracy', group: 'Task' },
    responseLevel: { name: 'Response-Level Balanced Accuracy', group: 'Task' },
    errorId: { name: 'ErrorID Balanced Accuracy', group: 'Task' },
  },
  stats: {
    stepLevelTpr: { name: 'Step-level true positive rate', unit: '%', better: 'higher' },
    stepLevelTnr: { name: 'Step-level true negative rate', unit: '%', better: 'higher' },
    responseLevelTpr: { name: 'Response-level true positive rate', unit: '%', better: 'higher' },
    responseLevelTnr: { name: 'Response-level true negative rate', unit: '%', better: 'higher' },
    errorIdTpr: { name: 'ErrorID true positive rate', unit: '%', better: 'higher' },
    errorIdTnr: { name: 'ErrorID true negative rate', unit: '%', better: 'higher' },
    stepPromptErrorAcc: { name: 'ErrorID balanced accuracy with step-level prompt', unit: '%', better: 'higher' },
    stepPromptErrorF1: { name: 'ErrorID balanced F1 with step-level prompt', unit: '%', better: 'higher' },
    stepPromptAccDelta: { name: 'ErrorID prompt change in balanced accuracy', unit: 'score', note: 'Step-level minus ErrorID prompt in percentage points, from Table 3.' },
    stepPromptF1Delta: { name: 'ErrorID prompt change in balanced F1', unit: 'score', note: 'Step-level minus ErrorID prompt in percentage points, from Table 3.' },
    stepLevelF1: { name: 'Step-Level Balanced F1', unit: '%', better: 'higher' },
    responseLevelF1: { name: 'Response-Level Balanced F1', unit: '%', better: 'higher' },
    errorIdF1: { name: 'ErrorID Balanced F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const comparison = tables.find((x) => /^Table 3\b.*Comparison of ErrorID performance/.test(x.caption)
      && x.rows[0]?.[1] === 'ErrorID Prompt' && x.rows[0]?.[2] === 'Step-Level Prompt');
    const t = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /Complete metrics for our three evaluation tasks/i.test(x.caption),
    );
    if (!t) throw new Error('hard2verify: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Process Reward Models\s*,\s*open-source models$/i.test(heading)) open = true;
        else if (/^Generative Critics\s*,\s*proprietary models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:generative critics|process reward models)/i.test(raw)) continue;

      const stepAcc = firstNum(r[3]);
      const stepF1 = firstNum(r[4]);
      const respAcc = firstNum(r[7]);
      const respF1 = firstNum(r[8]);
      const errAcc = firstNum(r[11]);
      const errF1 = firstNum(r[12]);

      if (stepAcc === undefined || respAcc === undefined || errAcc === undefined) continue;

      const metrics: Record<string, number> = {
        stepLevel: round(stepAcc, 2),
        responseLevel: round(respAcc, 2),
        errorId: round(errAcc, 2),
      };
      for (const [pos, key] of [[1, 'stepLevel'], [5, 'responseLevel'], [9, 'errorId']] as const) {
        if (t.rows[1]?.[pos] === 'TPR' && /^\d+(?:\.\d+)?$/.test(r[pos])) metrics[key + 'Tpr'] = Number(r[pos]);
        if (t.rows[1]?.[pos + 1] === 'TNR' && /^\d+(?:\.\d+)?$/.test(r[pos + 1])) metrics[key + 'Tnr'] = Number(r[pos + 1]);
      }
      const alternate = comparison?.rows.find((v) => v[0] === raw && v[1] === r[11] && v[4] === r[12]);
      if (alternate) {
        for (const [c, key] of [[2, 'stepPromptErrorAcc'], [3, 'stepPromptAccDelta'], [5, 'stepPromptErrorF1'], [6, 'stepPromptF1Delta']] as const) {
          if (/^[+-]?\d+(?:\.\d+)?$/.test(alternate[c])) metrics[key] = Number(alternate[c]);
        }
      }
      if (stepF1 !== undefined) metrics.stepLevelF1 = round(stepF1, 2);
      if (respF1 !== undefined) metrics.responseLevelF1 = round(respF1, 2);
      if (errF1 !== undefined) metrics.errorIdF1 = round(errF1, 2);

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((stepAcc + respAcc + errAcc) / 3, 2),
        metrics,
      });
    }

    if (rows.length < 25) throw new Error(`hard2verify: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
