import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2503.20215';
const PART_KEYS = ['mmlu', 'ceval', 'ifeval', 'gsm8k', 'math23k', 'math401'] as const;

export default {
  benchmark: 'voice-chat-in-house-qwen',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2503.20215 (Qwen Team, 2025).',
  headline: 'Plain unweighted mean accuracy (%) across six speech-chat evaluation datasets from Table 4 of the Qwen2.5-Omni report (arXiv:2503.20215).',
  aliases: {
    'Qwen2-7B (text)': 'qwen2-7b-instruct',
    'Qwen2-Audio': 'qwen2-audio-7b-instruct',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  },
  parts: {
    mmlu: 'MMLU (speech)',
    ceval: 'C-Eval (speech)',
    ifeval: 'IFEval (speech)',
    gsm8k: 'GSM8K (speech)',
    math23k: 'Math23K (speech)',
    math401: 'Math401 (speech)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const t = inlinePaperTables(html).find(
      (g) => g.length >= 7 && /Qwen2-Audio/i.test(g[0]?.[2] ?? '') && /Qwen2\.5-Omni-7B/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('voice-chat-in-house-qwen: Table 4 not found');
    const cols: Array<{ col: number; model: string; setting: string }> = [
      { col: 1, model: 'Qwen2-7B (text)', setting: 'Text instruction' },
      { col: 2, model: 'Qwen2-Audio', setting: 'Speech instruction' },
      { col: 3, model: 'Qwen2.5-Omni-7B', setting: 'Speech instruction' },
    ];
    const rows: LeaderboardRow[] = [];
    for (const sp of cols) {
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let ri = 0; ri < 6; ri++) {
        const v = num(t[ri + 1]?.[sp.col]);
        if (v !== undefined) {
          vals.push(v);
          metrics[PART_KEYS[ri]] = v;
        }
      }
      if (vals.length !== 6) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 6) * 100) / 100;
      rows.push({ model: sp.model, setting: sp.setting, score: mean, metrics });
    }
    if (rows.length !== 3) throw new Error(`voice-chat-in-house-qwen: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
