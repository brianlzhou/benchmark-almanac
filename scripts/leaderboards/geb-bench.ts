import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.04111';

const leaderboard: Leaderboard = {
  benchmark: 'geb-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Primary structural-motif matching accuracy average (%) across 25 vision-language models (Table 3)',
  terms: `Scores parsed from Table 3 of the GEB-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    sceneToStory: { name: 'Scene to Story', note: 'Scene-to-story structural matching accuracy (%)' },
    sceneToMath: { name: 'Scene to Math', note: 'Scene-to-math structural matching accuracy (%)' },
    storyToMath: { name: 'Story to Math', note: 'Story-to-math structural matching accuracy (%)' },
    pairedSceneId: { name: 'Paired Scene ID', note: 'Paired scene identification accuracy (%)' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+3\b/i.test(tbl.caption) && tbl.rows.some((r) => /Paired scene ID/i.test(r.join(' '))));
    if (!t) throw new Error('geb-bench: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 6) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const avg = firstNum(r[5] ?? '');
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      const scSt = firstNum(r[1] ?? '');
      const scMa = firstNum(r[2] ?? '');
      const stMa = firstNum(r[3] ?? '');
      const paired = firstNum(r[4] ?? '');
      if (scSt !== undefined) metrics.sceneToStory = round2(scSt);
      if (scMa !== undefined) metrics.sceneToMath = round2(scMa);
      if (stMa !== undefined) metrics.storyToMath = round2(stMa);
      if (paired !== undefined) metrics.pairedSceneId = round2(paired);

      out.push({
        model: raw,
        score: round2(avg),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
