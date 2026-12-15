import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot, round } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.764/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.764.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'LLaMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'LLaMA-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-14B': 'Qwen2.5-14B',
  'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'DeepSeek-R1': guardSnapshot('DeepSeek-R1'),
  'Qwen3-235B': 'Qwen3-235B-A22B',
  'QWQ-32B': 'QwQ-32B',
};

const board: Leaderboard = {
  benchmark: 'sec-fintables',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 2 and 3 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of the four primary 0-to-1 subtask scores (errNum Acc, missNum Acc, mean errType F1, and errLoc IoU) averaged across 1%, 10%, and 50% change scopes from Tables 2 and 3.',
  parts: {
    errNumAcc: { name: 'Error count accuracy', group: 'Subtask', note: 'Mean errNum accuracy (0 to 1) across 1%, 10%, and 50% change scopes (Table 2).' },
    missNumAcc: { name: 'Missing count accuracy', group: 'Subtask', note: 'Mean missNum accuracy (0 to 1) across 1%, 10%, and 50% change scopes (Table 2).' },
    errTypeF1: { name: 'Error type F1', group: 'Subtask', note: 'Mean F1 across FMT, MISS, and VAL categories and all three change scopes (Table 3).' },
    errLocIoU: { name: 'Error localization IoU', group: 'Subtask', note: 'Mean cell-level localization IoU (0 to 1) across 1%, 10%, and 50% change scopes (Table 3).' },
  },
  stats: {
    errLocPrec: { name: 'Error localization precision', unit: 'score', better: 'higher', note: 'Mean cell-level error localization precision across all three change scopes (Table 3).' },
    errNumMae: { name: 'Error count MAE', unit: 'score', better: 'lower', note: 'Mean errNum MAE across all three change scopes (Table 2).' },
    missNumMae: { name: 'Missing count MAE', unit: 'score', better: 'lower', note: 'Mean missNum MAE across all three change scopes (Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Change Scope\s+Model Name[\s\S]{0,120}errNum\s+missNum|errNum\s+missNum[\s\S]{0,120}Change Scope\s+Model Name/i, /Table\s+2:\s+Results of Error Count Prediction/i, 8000);
    const t3Sec = sliceBetween(text, /errType\s+errLoc[\s\S]{0,120}Change Scope\s+Model Name/i, /Table\s+3:\s+Fine-grained error categorization/i, 8000);

    const t2Acc = new Map<string, { errAcc: number[]; missAcc: number[]; errMae: number[]; missMae: number[] }>();
    for (const line of t2Sec.split(/\r?\n/)) {
      const m = line.match(
        /(GPT-5|LLaMA-3\.1-8B|LLaMA-3\.1-70B|Qwen2\.5-7B|Qwen2\.5-14B|Qwen2\.5-32B|Qwen2\.5-72B|DeepSeek-R1|Qwen3-235B|QWQ-32B)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)/,
      );
      if (!m) continue;
      const rec = t2Acc.get(m[1]) ?? { errAcc: [], missAcc: [], errMae: [], missMae: [] };
      rec.errAcc.push(Number(m[2]));
      rec.errMae.push(Number(m[4]));
      rec.missAcc.push(Number(m[6]));
      rec.missMae.push(Number(m[8]));
      t2Acc.set(m[1], rec);
    }

    const t3Acc = new Map<string, { typeF1: number[]; locPrec: number[]; locIoU: number[] }>();
    for (const line of t3Sec.split(/\r?\n/)) {
      const m = line.match(
        /(GPT-5|LLaMA-3\.1-8B|LLaMA-3\.1-70B|Qwen2\.5-7B|Qwen2\.5-14B|Qwen2\.5-32B|Qwen2\.5-72B|DeepSeek-R1|Qwen3-235B|QWQ-32B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/,
      );
      if (!m) continue;
      const rec = t3Acc.get(m[1]) ?? { typeF1: [], locPrec: [], locIoU: [] };
      // [fmtP, fmtF1, missP, missF1, valP, valF1, locP, locIoU]
      rec.typeF1.push((Number(m[3]) + Number(m[5]) + Number(m[7])) / 3);
      rec.locPrec.push(Number(m[8]));
      rec.locIoU.push(Number(m[9]));
      t3Acc.set(m[1], rec);
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const [rawKey, model] of Object.entries(MODEL_MAP)) {
      const d2 = t2Acc.get(rawKey);
      const d3 = t3Acc.get(rawKey);
      if (!d2 || !d3 || d2.errAcc.length !== 3 || d3.locIoU.length !== 3) {
        throw new Error(`sec-fintables: incomplete scope data for ${rawKey} (t2=${d2?.errAcc.length ?? 0}, t3=${d3?.locIoU.length ?? 0})`);
      }
      const errNumAcc = round(avg(d2.errAcc), 4);
      const missNumAcc = round(avg(d2.missAcc), 4);
      const errTypeF1 = round(avg(d3.typeF1), 4);
      const errLocIoU = round(avg(d3.locIoU), 4);
      rows.push({
        model,
        score: round((errNumAcc + missNumAcc + errTypeF1 + errLocIoU) / 4, 4),
        metrics: {
          errNumAcc,
          missNumAcc,
          errTypeF1,
          errLocIoU,
          errLocPrec: round(avg(d3.locPrec), 4),
          errNumMae: round(avg(d2.errMae), 3),
          missNumMae: round(avg(d2.missMae), 3),
        },
      });
    }
    return rows;
  },
};

export default board;
