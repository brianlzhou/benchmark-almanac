import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.06972';

const leaderboard: Leaderboard = {
  benchmark: 'generative-embedding-benchmark',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'VL-joint test-set overall score (%) for multimodal embedding models (Table 4)',
  terms: `Scores parsed from Table 4 of the Generative Embedding Benchmark paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    natural: { name: 'Natural', note: 'VL-joint Natural category score (%)' },
    scene: { name: 'Scene', note: 'VL-joint Scene category score (%)' },
    doc: { name: 'Doc', note: 'VL-joint Document category score (%)' },
  },
  stats: {
    visualOnlyOverall: { name: 'Visual-Only', note: 'Visual-only encoding mode overall score (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+4\b/i.test(tbl.caption) && tbl.rows.some((r) => /VL-joint/i.test(r.join(' '))));
    if (!t) throw new Error('generative-embedding-benchmark: Table 4 not found');

    const out: LeaderboardRow[] = [];
    let inRefSection = false;
    for (const r of t.rows) {
      if (r.length < 10) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      if (/^VLM Reference/i.test(raw)) {
        inRefSection = true;
        continue;
      }
      if (inRefSection) continue;
      if (/^(Contrastive|VLM-based)/i.test(raw)) continue;

      const vlOverall = firstNum(r[6] ?? '');
      if (vlOverall === undefined) continue;

      const metrics: Record<string, number> = {};
      const nat = firstNum(r[7] ?? '');
      const scene = firstNum(r[8] ?? '');
      const doc = firstNum(r[9] ?? '');
      const visOverall = firstNum(r[2] ?? '');
      if (nat !== undefined) metrics.natural = round2(nat);
      if (scene !== undefined) metrics.scene = round2(scene);
      if (doc !== undefined) metrics.doc = round2(doc);
      if (visOverall !== undefined) metrics.visualOnlyOverall = round2(visOverall);

      out.push({
        model: raw,
        score: round2(vlOverall),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
