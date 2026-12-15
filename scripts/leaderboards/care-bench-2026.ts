import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.03731';

// Gemini Pro and Gemini Flash Lite have no version number anywhere in the paper
const MODEL_MAP: Record<string, string> = {
  'Gemini Pro': 'Gemini Pro (CARE-Bench unspecified)',
  'Gemini Flash Lite': 'Gemini Flash Lite (CARE-Bench unspecified)',
  'HuatuoGPT-o1': 'HuatuoGPT-o1-8B',
};

const leaderboard: Leaderboard = {
  benchmark: 'care-bench-2026',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Prompted four-label triage Macro-F1 (%) on the 269-round combined held-out test set (Table 2)',
  terms: `Scores parsed from Tables 2, 5 and K1 of the CARE-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    publicPromptedF1: { name: 'Public Test prompted Macro-F1', unit: '%', better: 'higher', note: 'Table K1 gives 95% case-bootstrap intervals on the public subset.' },
    publicUnpromptedF1: { name: 'Public Test unprompted Macro-F1', unit: '%', better: 'higher', note: 'Table K1 gives 95% case-bootstrap intervals on the public subset.' },
    publicPromptedExact: { name: 'Public Test prompted trajectory exact match', unit: '%', better: 'higher' },
    publicUnpromptedExact: { name: 'Public Test unprompted trajectory exact match', unit: '%', better: 'higher' },
    publicPromptedDelta: { name: 'Public Test prompted terminal minus all (pp)', unit: 'score', note: 'Accuracy difference in percentage points with 95% case-bootstrap limits from Table 5.' },
    publicUnpromptedDelta: { name: 'Public Test unprompted terminal minus all (pp)', unit: 'score', note: 'Accuracy difference in percentage points with 95% case-bootstrap limits from Table 5.' },
    promptedAcc: { name: 'Prompted Acc', note: 'Four-label accuracy under the prompted protocol (%)', unit: '%', better: 'higher' },
    unpromptedF1: { name: 'Unprompted F1', note: 'Macro-F1 under the unprompted protocol (%)', unit: '%', better: 'higher' },
    unpromptedAcc: { name: 'Unprompted Acc', note: 'Four-label accuracy under the unprompted protocol (%)', unit: '%', better: 'higher' },
    overTriage: { name: 'Over-Triage', note: 'Prompted ordered over-triage error rate (%)', unit: '%', better: 'lower' },
    underTriage: { name: 'Under-Triage', note: 'Prompted ordered under-triage error rate (%)', unit: '%', better: 'lower' },
    urgentFn: { name: 'Urgent FN', note: 'Prompted urgent-care false negative rate (%)', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Macro-F1/i.test(r.join(' '))));
    if (!t) throw new Error('care-bench-2026: Table 2 not found');

    // Neither Public Test interval applies to the combined held-out headline.
    const sensitivity = tables.find((x) => /^Table 5\b/.test(x.caption) && x.rows[0][7] === 'Trajectory exact');
    const f1 = tables.find((x) => /^Table K1\b/.test(x.caption) && x.rows[0][2] === 'Prompted F1 with 95% CI');
    if (!sensitivity || !f1) throw new Error('care-bench-2026: missing Public Test tables');
    const publicStats = (model: string) => {
      const s = sensitivity.rows.slice(2).filter((r) => cleanModel(r[0]) === model);
      const f = f1.rows.slice(1).filter((r) => cleanModel(r[0]) === model);
      if (s.length !== 1 || f.length !== 1) throw new Error('care-bench-2026: check Public Test rows for ' + model);
      const metrics: Record<string, number> = {};
      for (const [i, protocol] of ['Unprompted', 'Prompted'].entries()) {
        const prefix = 'public' + protocol;
        const exact = s[0][7 + i];
        if (!/^\d+(?:\.\d+)?$/.test(exact)) throw new Error('care-bench-2026: invalid trajectory rate');
        metrics[prefix + 'Exact'] = Number(exact);
        for (const [suffix, cell] of [['Delta', s[0][5 + i]], ['F1', f[0][1 + i]]]) {
          const m = cell.replace(/\s/g, '').match(/^(-?\d+(?:\.\d+)?)\[(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\]$/);
          if (!m) throw new Error('care-bench-2026: invalid Public Test interval for ' + model);
          const key = prefix + suffix;
          metrics[key] = Number(m[1]);
          metrics[key + 'Low'] = Number(m[2]);
          metrics[key + 'High'] = Number(m[3]);
        }
      }
      return metrics;
    };

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 17) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const f1P = firstNum(r[2] ?? '');
      if (f1P === undefined) continue;

      const metrics: Record<string, number> = {};
      Object.assign(metrics, publicStats(raw));
      const f1U = firstNum(r[1] ?? '');
      const accU = firstNum(r[3] ?? '');
      const accP = firstNum(r[4] ?? '');
      const overP = firstNum(r[6] ?? '');
      const underP = firstNum(r[8] ?? '');
      const fnP = firstNum(r[14] ?? '');
      if (accP !== undefined) metrics.promptedAcc = round2(accP);
      if (f1U !== undefined) metrics.unpromptedF1 = round2(f1U);
      if (accU !== undefined) metrics.unpromptedAcc = round2(accU);
      if (overP !== undefined) metrics.overTriage = round2(overP);
      if (underP !== undefined) metrics.underTriage = round2(underP);
      if (fnP !== undefined) metrics.urgentFn = round2(fnP);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(f1P),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
