import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.11594';

const MODEL_MAP: Record<string, string> = {
  'Claude Sonnet 4.0': 'Claude Sonnet 4',
  'GPT-4.1 mini': 'GPT-4.1-mini',
  'GPT-4.1 nano': 'GPT-4.1-nano',
  'GPT-5 mini': 'GPT-5-mini',
  'GPT-5 nano': 'GPT-5-nano',
};

export default {
  benchmark: 'timestampeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TimeStampEval (arXiv:${ARXIV}) HTML Tables 50, 52, and 53, licensed under CC BY 4.0.`,
  headline: 'TimeStampEval unassisted fuzzy timestamp retrieval accuracy (%) for non-verbatim quotes under Text First Top layout on the Full benchmark from Table 50, with Exact Match accuracy in parts and median thinking tokens and average response time from Tables 52 and 53 in stats.',
  parts: {
    exactMatch: { name: 'Exact Match Accuracy', group: 'Task' },
  },
  stats: {
    fuzzyThinkingTokens: { name: 'Median Thinking Tokens (Fuzzy)', unit: 'tokens', better: 'lower' },
    fuzzyLatencySec: { name: 'Average Response Time (Fuzzy)', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t50 = tables.find(
      (x) => /Table 50\b/i.test(x.caption) && /unAssisted Fuzzy match/i.test(x.caption),
    );
    const t52 = tables.find(
      (x) => /Table 52\b/i.test(x.caption) && /Median thinking tokens/i.test(x.caption),
    );
    const t53 = tables.find(
      (x) => /Table 53\b/i.test(x.caption) && /Average response time/i.test(x.caption),
    );
    if (!t50) throw new Error('timestampeval: Table 50 not found');

    const tokByModel = new Map<string, number>();
    if (t52) {
      for (const r of t52.rows.slice(1)) {
        const m = (r[0] ?? '').trim();
        const v = firstNum(r[2]);
        if (m && v !== undefined) tokByModel.set(m.toLowerCase(), round(v, 0));
      }
    }

    const latByModel = new Map<string, number>();
    if (t53) {
      for (const r of t53.rows.slice(2)) {
        const m = (r[0] ?? '').trim();
        const v = firstNum(r[2]);
        if (m && v !== undefined) latByModel.set(m.toLowerCase(), round(v, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t50.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const exact = firstNum(r[1]);
      const fuzzy = firstNum(r[2]);
      if (fuzzy === undefined) continue;

      const metrics: Record<string, number> = {};
      if (exact !== undefined) metrics.exactMatch = round(exact, 1);
      const tok = tokByModel.get(raw.toLowerCase());
      if (tok !== undefined) metrics.fuzzyThinkingTokens = tok;
      const lat = latByModel.get(raw.toLowerCase());
      if (lat !== undefined) metrics.fuzzyLatencySec = lat;

      const mapped = MODEL_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: round(fuzzy, 1),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`timestampeval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
