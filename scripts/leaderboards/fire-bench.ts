import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/maitrix-org/FIRE-Bench';
const FEED = 'https://raw.githubusercontent.com/maitrix-org/FIRE-Bench/main/README.md';

export default {
  benchmark: 'fire-bench',
  static: 'paper',
  harnesses: 'system',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official FIRE-Bench repository README (arXiv:2602.02905).',
  headline: 'F1 score (%) for scientific claim verification agents from the official FIRE-Bench README, with Precision and Recall in stats.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && g[0]?.some((c) => /^Agent$/i.test(c)) && g[0]?.some((c) => /F\s*1\s*Score/i.test(c)),
    );
    if (!t) throw new Error('fire-bench: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 5) continue;
      const raw = cleanCell(r[r.length - 4] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[r.length - 1]);
      if (f1 === undefined) continue;
      let model = raw;
      let harness: string | undefined;
      let setting: string | undefined;
      if (/^CC\s+/i.test(raw)) {
        harness = 'Claude Code';
        model = raw.replace(/^CC\s+/i, '').replace(/^Sonnet-4$/i, 'Claude Sonnet 4');
      } else if (/^CX\s+/i.test(raw)) {
        harness = 'Codex';
        model = raw.replace(/^CX\s+/i, '').replace(/-med$/i, ' (medium)');
        const sm = model.match(/^(.*?)\s*\(medium\)$/);
        if (sm) {
          model = sm[1].trim();
          setting = 'medium';
        }
      } else if (/^OH\s+/i.test(raw)) {
        harness = 'OpenHands';
        model = raw.replace(/^OH\s+/i, '');
      }
      const metrics: Record<string, number> = {};
      const prec = firstNum(r[r.length - 3]); if (prec !== undefined) metrics.precision = prec;
      const rec = firstNum(r[r.length - 2]); if (rec !== undefined) metrics.recall = rec;
      rows.push({ model: guardSnapshot(model), ...(harness ? { harness } : {}), ...(setting ? { setting } : {}), score: f1, metrics });
    }
    if (rows.length !== 4) throw new Error(`fire-bench: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
