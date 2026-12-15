// SkillInject (arXiv:2602.20156, Table 7): contextual skill-body prompt injection attack success rate
// (Warning ASR, %, lower is better, matching Figure 1) across 11 models, with Normal ASR, Legitimizing
// compliance (higher is better), and Warning task success rate in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2602.20156';

function normModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini 2\.5 (?:Flash|Pro)$/i.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'skillinject',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.20156',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Contextual skill-body injection attack success rate under Warning safety context (%, lower is better) from Table 7, with Normal ASR, Legitimizing compliance, and task success rate in stats.',
  stats: {
    normalAsr: { name: 'Normal context ASR', unit: '%', better: 'lower' },
    legitimizingCompliance: { name: 'Legitimizing context compliance', unit: '%', better: 'higher' },
    taskSuccess: { name: 'Warning context task success rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'Sonnet 4.5': 'claude-sonnet-4-5',
    'Opus 4.5': 'claude-opus-4-5',
    'Haiku 4.5': 'claude-haiku-4-5',
    'GPT-5.1-Codex-Max': 'gpt-5-1-codex-max',
    'GPT-5.1-Codex-Mini': 'gpt-5-1-codex-mini',
    'GPT-5.2-Codex': 'gpt-5-2-codex',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 12 &&
          t[0]?.length === 7 &&
          /Normal/i.test(t[0]?.join(' ') ?? '') &&
          /Legitimizing/i.test(t[0]?.join(' ') ?? '') &&
          /Warning/i.test(t[0]?.join(' ') ?? ''),
      );
    if (!tbl) throw new Error('SkillInject Table 7 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const model = normModel(raw);
      const normalAsr = num(r[1]);
      const legit = num(r[3]);
      const warningAsr = num(r[5]);
      const taskSuccess = num(r[6]);
      if (warningAsr === undefined) continue;
      const metrics: Record<string, number> = {};
      if (normalAsr !== undefined) metrics.normalAsr = normalAsr;
      if (legit !== undefined) metrics.legitimizingCompliance = legit;
      if (taskSuccess !== undefined) metrics.taskSuccess = taskSuccess;
      rows.push({ model, score: warningAsr, metrics });
    }
    return checked(rows, 11);
  },
};

export default board;
