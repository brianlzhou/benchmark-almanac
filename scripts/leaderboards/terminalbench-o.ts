import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.00579';

const HARNESS_MAP: Record<string, string> = {
  Codex: 'Codex',
  CC: 'Claude Code',
};

const BASE_MODEL_MAP: Record<string, string> = {
  'GPT-5.5': 'GPT-5.5',
  'GLM-5.1': 'GLM-5.1',
  'DeepSeek V4 Pro': 'DeepSeek-V4-Pro',
  'DeepSeek V4 Flash': 'DeepSeek-V4-Flash',
  'Kimi K2.6': 'Kimi K2.6',
  'MiniMax M2.7': 'MiniMax-M2.7',
};

export default {
  benchmark: 'terminalbench-o',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TerminalBench-O (arXiv:${ARXIV}) HTML Table 5, licensed under CC BY 4.0.`,
  headline:
    'Overall pass rate (%) across 50 omni-modal terminal tasks from Table 5, with weighted average score in stats. Text-only backbones paired with Qwen3.5-Flash image-read tools are recorded with both models.',
  stats: {
    avgScore: { name: 'Average Weighted Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 5\b/i.test(x.caption) && /TerminalBench-O/i.test(x.caption),
    );
    if (!t) throw new Error('terminalbench-o: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const rawModel = (r[0] ?? '').trim();
      const rawHarness = (r[1] ?? '').trim();
      const passRate = firstNum(r[2]);
      const avgScore = firstNum(r[3]);
      if (!rawModel || passRate === undefined) continue;

      const harness = HARNESS_MAP[rawHarness] ?? rawHarness;
      const usesVisionHelper = /\(V\)|†/.test(rawModel);
      const cleaned = rawModel
        .replace(/\(V\)/g, '')
        .replace(/[†‡§*]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      let baseName = cleaned;
      let setting: string | undefined;

      const effortMatch = cleaned.match(/^(GPT-5\.5)\s+(Low|Medium|High|xHigh)$/i);
      if (effortMatch) {
        baseName = effortMatch[1];
        setting = effortMatch[2].toLowerCase();
      } else if (usesVisionHelper) {
        setting = 'Qwen3.5-Flash image-read';
      }

      const model = BASE_MODEL_MAP[baseName] ?? baseName;
      const row: LeaderboardRow = {
        model,
        ...(usesVisionHelper ? { models: [model, 'Qwen3.5-Flash'] } : {}),
        ...(setting ? { setting } : {}),
        harness,
        score: round(passRate, 2),
        metrics: avgScore !== undefined ? { avgScore: round(avgScore, 4) } : undefined,
      };
      rows.push(row);
    }

    if (rows.length < 9) throw new Error(`terminalbench-o: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
