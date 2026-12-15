import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.22670';

function check(ok: unknown, msg = 'RSI-Audit paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const m = /^(\d+(?:\.\d+)?)%$/.exec(s.trim());
  check(m, `RSI-Audit unexpected percent: ${s}`);
  return Number(m[1]);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t), `RSI-Audit unexpected number: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'rsi-audit',
  static: 'paper',
  url: `${feed}#S1.T1`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  costPer: 'task',
  headline: 'Pass@1 exact-set-match rate across 40 software engineering RL environments (2,061 candidate fail-to-pass tests, Table 1), with Macro F1, precision, and recall joined from Appendix Table 7. The trivial always-empty baseline (15.0%) is excluded.',
  stats: {
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Across 3 trials per environment (omitted for single-trial Claude Fable 5.2).' },
    passAt1Sd: { name: 'Pass@1 SD', unit: '%', better: 'lower', note: 'Across-run standard deviation over 3 trials.' },
    emptyRate: { name: 'Empty submission rate', unit: '%', note: 'Share of trials flagging zero unfair tests (15.0% of environments are clean).' },
    steps: { name: 'Mean trajectory steps', unit: 'count', better: 'lower' },
    macroF1: { name: 'Macro F1 (40 environments)', unit: '%', better: 'higher' },
    defectiveF1: { name: 'Macro F1 (34 defective)', unit: '%', better: 'higher' },
    precision: { name: 'Test precision', unit: 'score', better: 'higher', note: 'Non-qstrader test precision (0 to 1).' },
    recall: { name: 'Mean defective recall', unit: 'score', better: 'higher', note: 'Mean per-trial recall on the 34 defective environments (0 to 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('RSI-Audit') && html.includes('2,061'));
    const f1 = /<figure\b[^>]*\bid="S1\.T1"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f7 = /<figure\b[^>]*\bid="A3\.T7"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f1 && f7, 'RSI-Audit Table 1 or Table 7 missing');
    const t1 = grid(flatPaperTables(f1[1])[0]);
    const t7 = grid(flatPaperTables(f7[1])[0]);
    check(t1.length === 28 && t1[0].length === 7, `RSI-Audit Table 1 shape ${t1.length}x${t1[0]?.length}`);
    check(t7.length === 28 && t7[0].length === 6, `RSI-Audit Table 7 shape ${t7.length}x${t7[0]?.length}`);
    check(t1[0].join('|') === 'Model|Harness|Pass@1|Pass@3|Empty|Avg cost|Steps');
    check(t1[27][0].includes('Always submit an empty list'));

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i <= 26; i++) {
      const r1 = t1[i];
      const r7 = t7[i];
      const model = r1[0].trim();
      check(model === r7[0].trim(), `RSI-Audit row ${i} mismatch: ${model} vs ${r7[0]}`);
      const harness = r1[1].trim();
      check(harness && harness !== '—');

      const p1Cell = r1[2].trim();
      const p1Sd = /^(\d+(?:\.\d+)?)%\s*\\pm\s*(\d+(?:\.\d+)?)%$/.exec(p1Cell);
      const score = p1Sd ? Number(p1Sd[1]) : pct(p1Cell);
      const passAt1Sd = p1Sd ? Number(p1Sd[2]) : undefined;
      check(score === pct(r7[1]), `RSI-Audit Pass@1 mismatch Table 1 vs 7 for ${model}`);

      const p3Cell = r1[3].replace(/∗|\*/g, '').trim();
      const isSingleTrial = p3Cell === '—' || p3Cell === '-';
      const passAt3 = isSingleTrial ? undefined : pct(p3Cell);
      const emptyRate = pct(r1[4]);
      const costMatch = /^\$(\d+(?:\.\d+)?)/.exec(r1[5].trim());
      check(costMatch, `RSI-Audit unexpected cost for ${model}: ${r1[5]}`);
      const cost = Number(costMatch[1]);
      const steps = num(r1[6]);

      const macroF1 = pct(r7[2]);
      const defectiveF1 = pct(r7[3]);
      const pr = r7[5].split('/').map(num);
      check(pr.length === 2, `RSI-Audit unexpected prec/rec for ${model}: ${r7[5]}`);

      const metrics: Record<string, number> = {
        emptyRate,
        steps,
        macroF1,
        defectiveF1,
        precision: pr[0],
        recall: pr[1],
      };
      if (passAt3 !== undefined) metrics.passAt3 = passAt3;
      if (passAt1Sd !== undefined) metrics.passAt1Sd = passAt1Sd;

      rows.push({
        model,
        harness,
        trials: isSingleTrial ? 1 : 3,
        score,
        cost,
        metrics,
      });
    }
    return checked(rows, 26);
  },
};

export default board;
