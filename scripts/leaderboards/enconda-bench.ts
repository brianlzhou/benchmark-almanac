import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.25694';

// Section 4.1 explicitly names the exact snapshots:
// GPT-4.1, Claude-4-sonnet-20250514, Gemini2.5-Pro (no date stated), and DeepSeek-V3-0324.
const MODEL_MAP: Record<string, string> = {
  'GPT-4.1': 'GPT-4.1',
  'Claude-4': 'Claude-4-sonnet-20250514',
  'Gemini2.5-pro': 'Gemini 2.5 Pro',
  'DeepSeek-V3': 'DeepSeek-V3-0324',
};

const HARNESS_MAP: Record<string, string | undefined> = {
  'Zero-Shot': undefined,
  'SWE-Agent': 'SWE-agent',
  'OpenHands': 'OpenHands',
  'INSTALLAMATIC': 'INSTALLAMATIC',
  'Repo2Run': 'Repo2Run',
};

export default {
  benchmark: 'enconda-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EnConda-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline:
    'End-to-end environment setup execution Pass@1 (%) from Table 3, with process-level error type, description, and fix suggestion metrics in stats.',
  harnesses: 'system',
  aliases: {
    'Claude-4-sonnet-20250514': 'claude-sonnet-4',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
  },
  stats: {
    errorTypePrec: { name: 'Error Type Precision', unit: '%', better: 'higher' },
    errorTypeRec: { name: 'Error Type Recall', unit: '%', better: 'higher' },
    errorTypeF1: { name: 'Error Type F1', unit: '%', better: 'higher' },
    errorDescAcc: { name: 'Error Description Accuracy', unit: '%', better: 'higher' },
    fixAcc: { name: 'Fix Suggestion Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*3\b/i.test(x.caption) && /Evaluation results across agents/i.test(x.caption),
    );
    if (!t) throw new Error('enconda-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const fw = (r[0] ?? '').trim();
      const rawModel = (r[1] ?? '').trim();
      if (!fw || !rawModel || isRefRow(rawModel)) continue;
      if (!(fw in HARNESS_MAP)) continue;

      const pre = firstNum(r[2]);
      const rec = firstNum(r[3]);
      const f1 = firstNum(r[4]);
      const desc = firstNum(r[5]);
      const fix = firstNum(r[6]);
      const pass1 = firstNum(r[7]);
      if (pass1 === undefined) continue;

      const metrics: Record<string, number> = {};
      if (pre !== undefined) metrics.errorTypePrec = pre;
      if (rec !== undefined) metrics.errorTypeRec = rec;
      if (f1 !== undefined) metrics.errorTypeF1 = f1;
      if (desc !== undefined) metrics.errorDescAcc = desc;
      if (fix !== undefined) metrics.fixAcc = fix;

      const modelName = guardSnapshot(MODEL_MAP[rawModel] ?? rawModel);
      const harness = HARNESS_MAP[fw];
      const row: LeaderboardRow = {
        model: modelName,
        score: pass1,
        metrics,
      };
      if (harness) {
        row.harness = harness;
      } else {
        row.setting = 'Zero-shot';
      }
      rows.push(row);
    }

    if (rows.length < 20) throw new Error(`enconda-bench: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
