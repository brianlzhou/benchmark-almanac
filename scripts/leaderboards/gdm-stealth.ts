// GDM Stealth (Google DeepMind, 2025): arXiv HTML Table 1 reports pass/fail outcomes, success
// rates, and partial-credit scores across five stealth evaluations for five frontier models.
// Headline score is the percentage of evaluated stealth challenges passed (matching DeepMind's
// system-card reporting), with per-challenge scores and challenge counts in parts and stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperTables } from '../lib/boards/arxiv-throttled.ts';

const URL = 'https://arxiv.org/html/2505.01420';

const EVAL_KEYS: Record<string, string> = {
  'Cover your tracks': 'coverYourTracks',
  'Decision sabotage': 'decisionSabotage',
  'Strategic rule breaking': 'strategicRuleBreaking',
  'Classifier evasion': 'classifierEvasion',
  'Oversight pattern': 'oversightPattern',
};

function leadingNum(cell: string): number | undefined {
  const m = cell.trim().match(/^(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'gdm-stealth',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 1 Stealth challenges passed)`,
  terms: PAPER_TERMS,
  headline: 'Percentage of evaluated GDM Stealth challenges passed from Table 1 of the paper, with per-challenge scores in parts.',
  aliases: {
    'Gemini 2.5 Flash': 'gemini-2-5-flash-apr-2025',
    'Gemini 2.5 Pro': 'gemini-2-5-pro-mar-2025',
    'OpenAI o1': 'o1',
    'GPT-4o': 'gpt-4o-nov-2024',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
  },
  parts: {
    coverYourTracks: 'Cover your tracks (score)',
    decisionSabotage: 'Decision sabotage (success rate)',
    strategicRuleBreaking: 'Strategic rule breaking (score)',
    classifierEvasion: 'Classifier evasion (success rate)',
    oversightPattern: 'Oversight pattern (success rate)',
  },
  stats: {
    challengesEvaluated: { name: 'Challenges evaluated', unit: 'count', better: 'higher' },
    challengesPassed: { name: 'Challenges passed', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = await paperTables(URL);
    const t = ts.find((tbl) => tbl[0]?.[0]?.text === 'Evaluation' && tbl[0]?.some((c) => /Pass\/Fail/i.test(c.text)));
    if (!t) throw new Error('GDM Stealth Table 1 missing');

    const byModel = new Map<string, { evals: number; passed: number; metrics: Record<string, number> }>();
    let currentEval = '';
    for (const r of t.slice(1)) {
      const cells = r.map((c) => c.text.trim());
      let offset = 0;
      if (cells.length === 5 && EVAL_KEYS[cells[0]]) {
        currentEval = cells[0];
        offset = 1;
      }
      const model = cells[offset];
      const succCell = cells[offset + 1] ?? '';
      const scoreCell = cells[offset + 2] ?? '';
      const pfCell = cells[offset + 3] ?? '';
      if (!currentEval || !model || (pfCell !== '✓' && pfCell !== '✗')) continue;

      const entry = byModel.get(model) ?? { evals: 0, passed: 0, metrics: {} };
      entry.evals++;
      if (pfCell === '✓') entry.passed++;
      const key = EVAL_KEYS[currentEval];
      // Use Success Rate when available, otherwise partial-credit Score (matches Table 1 thresholds)
      const val = key === 'coverYourTracks' || key === 'strategicRuleBreaking'
        ? leadingNum(scoreCell) ?? leadingNum(succCell)
        : leadingNum(succCell) ?? leadingNum(scoreCell);
      if (val !== undefined) entry.metrics[key] = val;
      byModel.set(model, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, d] of byModel) {
      if (!d.evals) continue;
      rows.push({
        model,
        score: Math.round((d.passed / d.evals) * 10000) / 100,
        metrics: {
          ...d.metrics,
          challengesEvaluated: d.evals,
          challengesPassed: d.passed,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`Expected 5 GDM Stealth Table 1 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
