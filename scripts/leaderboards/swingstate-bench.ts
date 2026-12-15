import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.17741';

const MODELS: Record<string, string> = {
  'Claude Opus 5.5': 'Claude Opus 5.5',
  'GPT-6.1 Sol': 'GPT-6.1 Sol',
  'Claude Sonnet 5.5': 'Claude Sonnet 5.5',
  'GPT-6 Luna': 'GPT-6 Luna',
  'Gemini 3.1 Pro': 'gemini-3.1-pro-preview',
  'Claude Haiku 5.5': 'Claude Haiku 5.5',
  'Gemini 3.8 Flash': 'Gemini 3.8 Flash',
};

function check(ok: unknown, msg = 'SwingState paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `SwingState unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'swingstate-bench',
  static: 'paper',
  url: `${feed}#S3.T2`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Brier loss multiplied by 100 on Election Day (T5, after search) across all 506 contested 2026 U.S. midterm races (Table 2), with cohort and office breakdowns from Table 9. Lower is better. Polymarket (3.53) and the model average (4.62) are excluded.',
  parts: {
    broad: { name: 'Broad cohort (110 races)', unit: 'score', better: 'lower', group: 'Cohort', note: 'T1 Polymarket price between 10% and 90%.' },
    competitive: { name: 'Competitive cohort (57 races)', unit: 'score', better: 'lower', group: 'Cohort', note: 'T1 Polymarket price between 20% and 80%.' },
    senate: { name: 'Senate (35 races)', unit: 'score', better: 'lower', group: 'Office' },
    house: { name: 'House (435 races)', unit: 'score', better: 'lower', group: 'Office' },
    governor: { name: 'Governor (36 races)', unit: 'score', better: 'lower', group: 'Office' },
  },
  stats: {
    ece: { name: 'Expected calibration error (ECE)', unit: 'score', better: 'lower' },
    accuracy: { name: 'Winner accuracy (all 506)', unit: '%', better: 'higher' },
    competitiveAccuracy: { name: 'Winner accuracy (competitive 57)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('SwingState') && html.includes('gemini-3.1-pro-preview') && html.includes('506 races'));
    const f2 = /<figure\b[^>]*\bid="S3\.T2"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f9 = /<figure\b[^>]*\bid="A2\.T9"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f2 && f9, 'SwingState Table 2 or Table 9 missing');
    const t2 = grid(flatPaperTables(f2[1])[0]);
    const t9 = grid(flatPaperTables(f9[1])[0]);
    check(t2.length === 9 && t2[0].length === 7, `SwingState Table 2 shape ${t2.length}x${t2[0]?.length}`);
    check(t9.length === 11 && t9[0].length === 14, `SwingState Table 9 shape ${t9.length}x${t9[0]?.length}`);
    check(t2[1][1].trim() === 'Polymarket' && t9[2][1].trim() === 'Polymarket' && t9[10][1].trim() === 'Model average');

    const rows: LeaderboardRow[] = [];
    for (let k = 0; k < 7; k++) {
      const r2 = t2[2 + k];
      const r9 = t9[3 + k];
      check(Number(r2[0].trim()) === k + 1 && Number(r9[0].trim()) === k + 1);
      const raw = r2[1].trim();
      check(raw === r9[1].trim(), `SwingState model mismatch Table 2 vs 9: ${raw} vs ${r9[1]}`);
      const model = MODELS[raw];
      check(model, `SwingState unexpected model: ${raw}`);
      const score = num(r2[2]);
      check(score === num(r9[2]), `SwingState Brier mismatch Table 2 vs 9 for ${raw}`);
      const ece = num(r2[3]);
      const accuracy = num(r9[3]);
      const broad = num(r9[4]);
      const competitive = num(r9[6]);
      const competitiveAccuracy = num(r9[7]);
      const senate = num(r9[8]);
      const house = num(r9[10]);
      const governor = num(r9[12]);
      check(Math.abs(competitive - num(r2[4])) <= 0.11, `SwingState competitive Brier mismatch for ${raw}`);
      rows.push({
        model,
        setting: 'Election Day T5, after search',
        date: '2026-11-03',
        score,
        metrics: {
          broad,
          competitive,
          senate,
          house,
          governor,
          ece,
          accuracy,
          competitiveAccuracy,
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
