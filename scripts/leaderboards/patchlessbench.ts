import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.13924';

function check(ok: unknown, msg = 'PatchlessBench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `PatchlessBench unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'patchlessbench',
  static: 'paper',
  url: `${feed}#S4.T2`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  costPer: 'run',
  headline: 'Mean recall across three attempts on 100 tasks (89 high-severity security fixes inside the pre-advisory window, Table 2), with 95% bootstrap confidence intervals from Table 10.',
  stats: {
    scoreAt3: { name: 'Score@3 (top 3 alerts per reply)', unit: '%', better: 'higher', note: 'Recall keeping only up to three alerts per reply.' },
    fixesRaised: { name: 'Mean fixes raised', unit: 'count', better: 'higher', note: 'Out of 89 high-severity fixes per attempt.' },
    precision: { name: 'Pooled precision', unit: 'score', better: 'higher', note: 'Fraction of alerts matching a target high-severity fix (0 to 1).' },
    wrongAlertsPerTask: { name: 'Wrong alerts per task', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('PatchlessBench') && html.includes('89 fixes'));
    const get = (id: string) => {
      const m = new RegExp(`<figure\\b[^>]*\\bid="${id.replace(/\./g, '\\.')}"[^>]*>([\\s\\S]*?)<\\/figure>`, 'i').exec(html);
      check(m, `PatchlessBench ${id} missing`);
      return grid(flatPaperTables(m[1])[0]);
    };
    const t2 = get('S4.T2');
    const t5 = get('A2.T5');
    const t10 = get('A7.T10');
    const t22 = get('A17.T22');
    check(t2.length === 9 && t2[0].length === 8, `PatchlessBench Table 2 shape ${t2.length}x${t2[0]?.length}`);
    check(t5.length === 10 && t10.length === 9 && t22.length === 9);
    check(t2[0][0] === 'Configuration (effort)' && t2[0][1] === 'Score (%)' && t2[0][7] === 'Score@3 (%)');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i <= 8; i++) {
      const r2 = t2[i];
      const r5 = t5[i];
      const r10 = t10[i];
      const r22 = t22[i];
      const cfg = r2[0].trim();
      check(cfg === r10[0].trim() && cfg === r22[0].trim(), `PatchlessBench row ${i} mismatch: ${cfg}`);
      const cm = /^(.+?)\s*\((xhigh|high|medium|low|max)\)$/.exec(cfg);
      check(cm, `PatchlessBench unexpected config: ${cfg}`);
      const model = cm[1].trim();
      const effort = cm[2];
      check(r5[4].trim() === effort, `PatchlessBench effort mismatch at row ${i}`);
      const harness = r5[1].trim();
      check(harness === 'Codex' || harness === 'Claude Code' || harness === 'Gemini CLI');

      const score = num(r2[1]);
      check(score === num(r10[1]), `PatchlessBench score mismatch Table 2 vs 10 for ${cfg}`);
      const fixesRaised = num(r2[3]);
      const precision = num(r2[4]);
      const wrongAlertsPerTask = num(r2[5]);
      const scoreAt3 = num(r2[7]);
      const attempts = r2[2].split('/').map((s) => num(s));
      check(attempts.length === 3);
      const meanAtt = (attempts[0] + attempts[1] + attempts[2]) / 3;
      check(Math.abs(score - meanAtt) <= 0.11, `PatchlessBench attempt mean mismatch for ${cfg}`);

      const ci = /^(\d+(?:\.\d+)?)\s+to\s+(\d+(?:\.\d+)?)$/.exec(r10[2].trim());
      check(ci, `PatchlessBench CI mismatch for ${cfg}: ${r10[2]}`);

      const costRaw = r22[5].split(',').map((s) => s.trim());
      check(costRaw.length === 3);
      const cost = costRaw.every((c) => /^\d+(?:\.\d+)?$/.test(c))
        ? Number(((Number(costRaw[0]) + Number(costRaw[1]) + Number(costRaw[2])) / 3).toFixed(2))
        : undefined;

      rows.push({
        model,
        harness,
        setting: `${effort} effort`,
        date: '2026-12-03',
        trials: 3,
        score,
        low: Number(ci[1]),
        high: Number(ci[2]),
        ...(cost !== undefined ? { cost } : {}),
        metrics: { scoreAt3, fixesRaised, precision, wrongAlertsPerTask },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
