import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.15189';

export default {
  benchmark: 'wordinferbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from WordInferBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'WordInferBench average exact pass rate (%) across descriptive, referential, and inferential Microsoft Word editing tasks from Table 2.',
  stats: {
    attrAcc: { name: 'Average attribute accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Descriptive/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('wordinferbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const pass = firstNum(r[7]);
      if (pass === undefined) continue;
      let harness: string | undefined;
      let model = raw;
      const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      if (m) {
        harness = /^Kimi CLI$/i.test(m[1].trim()) ? 'Kimi Code' : m[1].trim();
        model = m[2].trim();
      }
      if (/^(?:Opus|Sonnet|Haiku)\s+[\d.]+$/i.test(model)) model = `Claude ${model}`;
      const attr = firstNum(r[8]);
      rows.push({
        model: guardSnapshot(model),
        score: round(pass, 1),
        ...(harness ? { harness } : {}),
        ...(attr !== undefined ? { metrics: { attrAcc: round(attr, 1) } } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`wordinferbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
