import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.10366';

const MODEL_MAP: Record<string, string> = {
  'O4-mini': 'o4-mini',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
  'Claude-4.6-Sonnet': 'Claude Sonnet 4.6',
  // Keep multi-model agent pipelines distinct so they never credit base gpt-4o
  'Jedi-3B w/GPT4o': 'Jedi-3B-GPT4o-Pipeline',
  'Jedi-7B w/GPT4o': 'Jedi-7B-GPT4o-Pipeline',
  'UI-Tars-2B': 'UI-TARS-2B',
  'UI-Tars-1.5-7B': 'UI-TARS-1.5-7B',
};

const leaderboard: Leaderboard = {
  benchmark: 'dsagentbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall task accuracy (%) under Screenshot observation across 275 data-science workflows (Tables 3 and 13)',
  terms: `Scores parsed from Table 3 and Table 13 of the DSAgentBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    da: { name: 'Data Acquisition', note: 'Data acquisition task accuracy (%)' },
    eda: { name: 'EDA', note: 'Exploratory data analysis task accuracy (%)' },
    fe: { name: 'Feature Eng.', note: 'Feature engineering task accuracy (%)' },
    modeling: { name: 'Modeling', note: 'Modeling task accuracy (%)' },
    vis: { name: 'Visualization', note: 'Visualization task accuracy (%)' },
    eval: { name: 'Evaluation', note: 'Model evaluation task accuracy (%)' },
  },
  stats: {
    a11yOverall: { name: 'Screenshot+A11y', note: 'Overall accuracy with Screenshot plus Accessibility Tree (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tClosed = tables.find((t) => /Table\s+3\b/i.test(t.caption) && t.rows.some((r) => /Claude-4\.6-Sonnet/i.test(r[0] ?? '')));
    if (!tClosed) throw new Error('dsagentbench: Table 3 not found');
    const tOpen = tables.find((t) => /Table\s+13\b/i.test(t.caption) && t.rows.some((r) => /OpenCUA-72B/i.test(r[0] ?? '')));

    const out: LeaderboardRow[] = [];
    const ingest = (rows: string[][]) => {
      for (const r of rows) {
        if (r.length < 8) continue;
        const raw = cleanModel(r[0] ?? '');
        if (!raw || /^(model|human)/i.test(raw)) continue;
        const overall = firstNum(r[7] ?? '');
        if (overall === undefined) continue;

        const mapped = MODEL_MAP[raw] ?? guardSnapshot(raw, 'DSAgentBench');
        const metrics: Record<string, number> = {};
        const cols: Array<[number, string]> = [
          [1, 'da'],
          [2, 'eda'],
          [3, 'fe'],
          [4, 'modeling'],
          [5, 'vis'],
          [6, 'eval'],
        ];
        for (const [idx, key] of cols) {
          const v = firstNum(r[idx] ?? '');
          if (v !== undefined) metrics[key] = round2(v);
        }
        const a11y = r.length >= 15 ? firstNum(r[14] ?? '') : undefined;
        if (a11y !== undefined) metrics.a11yOverall = round2(a11y);

        out.push({
          model: mapped,
          score: round2(overall),
          metrics,
        });
      }
    };

    ingest(tClosed.rows);
    if (tOpen) ingest(tOpen.rows);
    return out;
  },
};

export default leaderboard;
