import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';

// Stable Cinemetrics / SCINE (arXiv:2509.26555, NeurIPS 2025)
// Appendix A.8 Table 13: Average taxonomy adherence scores (1 to 5 scale)
// across Camera, Events, Lighting, and Setup on recently released text-to-video
// models (evaluated with the authors' trained VLM evaluator; main Section 4
// 13-model human-annotated results are presented only as radar/bar figures).
//
// All 5 text-to-video models map directly to catalog T2V checkpoints:
//   Veo 3 Fast -> Veo 3 Fast (veo-3-fast)
//   Wan 2.2 14B -> Wan2.2-T2V-A14B
//   Wan 2.1 14B -> Wan2.1-T2V-14B
//   Wan 2.2 5B -> Wan2.2-TI2V-5B
//   Wan 2.1 1B -> Wan2.1-T2V-1.3B

const ARXIV_ID = '2509.26555';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

const MODEL_MAP: Record<string, string> = {
  'Veo 3 Fast': 'Veo 3 Fast',
  'Wan 2.2 14B': 'Wan2.2-T2V-A14B',
  'Wan 2.1 14B': 'Wan2.1-T2V-14B',
  'Wan 2.2 5B': 'Wan2.2-TI2V-5B',
  'Wan 2.1 1B': 'Wan2.1-T2V-1.3B',
};

export default {
  benchmark: 'stable-cinemetrics',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Overall average filmmaking taxonomy adherence score (1 to 5 scale) across Camera, Events, Lighting, and Setup on recent text-to-video models in Stable Cinemetrics (Appendix A.8 Table 13).',
  terms: 'Published under CC BY-NC-SA 4.0 (arXiv:2509.26555).',
  parts: {
    camera: { name: 'Camera', unit: 'score' },
    events: { name: 'Events', unit: 'score' },
    lighting: { name: 'Lighting', unit: 'score' },
    setup: { name: 'Setup', unit: 'score' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const table = tables.find(
      (t) =>
        /Table\s*13\b/i.test(t.caption) &&
        /video generative models/i.test(t.caption),
    );
    if (!table) throw new Error('stable-cinemetrics: Table 13 not found');

    const rows: LeaderboardRow[] = [];

    for (const r of table.rows) {
      if (r.length < 6) continue;
      const rawName = cleanLtxCell(r[0] ?? '');
      if (!rawName || /^Model$/i.test(rawName)) continue;

      const camera = firstNum(r[1]);
      const events = firstNum(r[2]);
      const lighting = firstNum(r[3]);
      const setup = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (camera !== undefined) metrics.camera = camera;
      if (events !== undefined) metrics.events = events;
      if (lighting !== undefined) metrics.lighting = lighting;
      if (setup !== undefined) metrics.setup = setup;

      rows.push({
        model: MODEL_MAP[rawName] ?? rawName,
        score: overall,
        metrics,
      });
    }

    if (rows.length < 5) {
      throw new Error(
        `stable-cinemetrics: expected 5 rows from Table 13, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
