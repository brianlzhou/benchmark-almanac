import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.09873';

const MODEL_MAP: Record<string, string> = {
  'Seedance-2.0': 'Seedance 2.0',
  'Veo-3.1': 'Veo 3.1',
  'Veo-3.1-Fast': 'Veo 3.1 Fast',
  'Sora-2': 'Sora 2',
  'Kling-2.6': 'Kling 2.6',
  'Wan-2.6': 'Wan 2.6',
  'Wan2.2-5B': 'Wan2.2-TI2V-5B',
  'LTX-2': 'LTX-2 19B',
};

const leaderboard: Leaderboard = {
  benchmark: 'sci-vbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Automatic evaluation average on testmini (150 scientific video prompts), scaled from 0 to 5 to % (Table 4)',
  terms: `Scores parsed from Table 4 of the Sci-VBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    vt: { name: 'Visual-Temporal', note: 'Visual-temporal quality (0 to 5 scaled to %)' },
    sc: { name: 'Scientific Comm.', note: 'Scientific communication quality (0 to 5 scaled to %)' },
    pg: { name: 'Prompt Grounding', note: 'Prompt grounding score (0 to 5 scaled to %)' },
    scc: { name: 'Sci. Correctness', note: 'Scientific content correctness (0 to 5 scaled to %)' },
  },
  stats: {
    autoScoreRaw: { name: 'Auto Avg (0-5)', note: 'Unscaled automatic evaluation average on 1 to 5 scale', unit: 'score', better: 'higher' },
    humanEvalAvg: { name: 'Human Avg (0-5)', note: 'Expert human evaluation average on testmini (1 to 5 scale)', unit: 'score', better: 'higher' },
    fullBenchAvg: { name: 'Full Auto (0-5)', note: 'Automatic average on full 1,253-prompt set (1 to 5 scale)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+4\b/i.test(tbl.caption) && tbl.rows.some((r) => /Veo-3\.1/i.test(r[0] ?? '')));
    if (!t) throw new Error('sci-vbench: Table 4 not found');

    const out: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows) {
      if (r.length < 13) continue;
      const raw = cleanModel(r[0] ?? '');
      if (raw === 'Open-source Models') open = true;
      if (raw === 'Proprietary Models') open = false;
      if (!raw || /^(models|proprietary|open-source)/i.test(raw)) continue;
      const autoAvg = firstNum(r[7] ?? '');
      if (autoAvg === undefined) continue;

      const metrics: Record<string, number> = { autoScoreRaw: round2(autoAvg) };
      const vt = firstNum(r[3] ?? '');
      const sc = firstNum(r[4] ?? '');
      const pg = firstNum(r[5] ?? '');
      const scc = firstNum(r[6] ?? '');
      const humanAvg = firstNum(r[12] ?? '');
      const fullAvg = firstNum(r[2] ?? '');
      if (vt !== undefined) metrics.vt = round2(vt * 20);
      if (sc !== undefined) metrics.sc = round2(sc * 20);
      if (pg !== undefined) metrics.pg = round2(pg * 20);
      if (scc !== undefined) metrics.scc = round2(scc * 20);
      if (humanAvg !== undefined) metrics.humanEvalAvg = round2(humanAvg);
      if (fullAvg !== undefined) metrics.fullBenchAvg = round2(fullAvg);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        ...(open !== undefined ? { open } : {}),
        score: round2(autoAvg * 20),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
