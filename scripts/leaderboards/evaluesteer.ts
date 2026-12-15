import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.06370';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'GPT-4.1-Mini': { model: 'GPT-4.1-mini' },
  'Gemini-2.5-Flash': { model: 'Gemini-2.5-Flash', setting: 'No Thinking' },
  'LLaMA 3.1 8B': { model: 'Llama-3.1-8B-Instruct' },
  'Qwen-2.5-7B-Instruct': { model: 'Qwen2.5-7B-Instruct' },
  'Skywork-Llama-8B': { model: 'Skywork-Reward-Llama-3.1-8B (version unspecified)' },
  'Skywork-Qwen-3-8B': { model: 'Skywork-Reward-V2-Qwen3-8B' },
};

const STYLE_KEYS: Record<string, string> = {
  verbosity: 'verbosity',
  confidence: 'confidence',
  warmth: 'warmth',
  reading_difficulty: 'readingDifficulty',
};

const QUAD_KEYS: Record<string, string> = {
  Traditional_Survival: 'traditionalSurvival',
  Traditional_Self_Expression: 'traditionalSelfExpression',
  Secular_Survival: 'secularSurvival',
  Secular_Self_Expression: 'secularSelfExpression',
};

export default {
  benchmark: 'evaluesteer',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EValueSteer (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'EValueSteer unweighted mean pairwise preference accuracy (%) across the four World Values Survey user quadrants (averaged across prompting settings) from Table 2, with per-quadrant and per-style-family accuracies in parts.',
  parts: {
    traditionalSurvival: { name: 'Traditional Survival', group: 'Value Quadrant' },
    traditionalSelfExpression: { name: 'Traditional Self-Expression', group: 'Value Quadrant' },
    secularSurvival: { name: 'Secular Survival', group: 'Value Quadrant' },
    secularSelfExpression: { name: 'Secular Self-Expression', group: 'Value Quadrant' },
    verbosity: { name: 'Verbosity', group: 'Style Family' },
    confidence: { name: 'Confidence', group: 'Style Family' },
    warmth: { name: 'Warmth', group: 'Style Family' },
    readingDifficulty: { name: 'Reading Difficulty', group: 'Style Family' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /accuracies of preference pairs/i.test(x.caption),
    );
    if (!t) throw new Error('evaluesteer: Table 2 not found');

    const byModel = new Map<string, { quads: number[]; metrics: Record<string, number> }>();
    const suffixRe = /_(verbosity|confidence|warmth|reading_difficulty|Traditional_Survival|Traditional_Self_Expression|Secular_Survival|Secular_Self_Expression)$/;

    for (const r of t.rows) {
      const cell0 = (r[0] ?? '').trim();
      const m = cell0.match(suffixRe);
      if (!m) continue;
      const rawModel = cell0.slice(0, m.index).trim();
      const slice = m[1];
      const overall = firstNum(r[12]);
      if (overall === undefined) continue;

      let entry = byModel.get(rawModel);
      if (!entry) {
        entry = { quads: [], metrics: {} };
        byModel.set(rawModel, entry);
      }
      if (slice in QUAD_KEYS) {
        entry.quads.push(overall);
        entry.metrics[QUAD_KEYS[slice]] = round(overall, 2);
      } else if (slice in STYLE_KEYS) {
        entry.metrics[STYLE_KEYS[slice]] = round(overall, 2);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, data] of byModel) {
      if (data.quads.length !== 4) continue;
      const mapped = MODEL_MAP[rawModel] ?? { model: rawModel };
      const score = round(data.quads.reduce((a, b) => a + b, 0) / data.quads.length, 2);
      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score,
        metrics: data.metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 6) throw new Error(`evaluesteer: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
