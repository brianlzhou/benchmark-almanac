import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.24897';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  // Appendix B.1 specifies gemini-2.5-flash-image-preview ("Nano Banana")
  if (s === 'Nano Banana') return 'gemini-2.5-flash-image-preview';
  if (s === 'BAGEL') return 'BAGEL';
  if (s === 'Janus-Pro') return 'Janus-Pro (size unspecified)';
  return s;
}

function splitPair(cell: string): [number | undefined, number | undefined] {
  const parts = cell.split('/');
  if (parts.length < 2) return [firstNum(cell), undefined];
  return [firstNum(parts[0]), firstNum(parts[1])];
}

export default {
  benchmark: 'realunify',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RealUnify (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    uegAvg: { name: 'UEG Average', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    wk: { name: 'World Knowledge', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    cr: { name: 'Commonsense Reasoning', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    mr1: { name: 'Mathematical Reasoning I', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    lr: { name: 'Logical Reasoning', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    sr: { name: 'Scientific Reasoning', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    c2i: { name: 'Code-to-Image', group: 'Understanding Enhances Generation', unit: '%', better: 'higher' },
    geuAvg: { name: 'GEU Average', group: 'Generation Enhances Understanding', unit: '%', better: 'higher' },
    mr2: { name: 'Mathematical Reasoning II', group: 'Generation Enhances Understanding', unit: '%', better: 'higher' },
    mt: { name: 'Mental Tracking', group: 'Generation Enhances Understanding', unit: '%', better: 'higher' },
    af: { name: 'Attentional Focusing', group: 'Generation Enhances Understanding', unit: '%', better: 'higher' },
    cn: { name: 'Cognitive Navigation', group: 'Generation Enhances Understanding', unit: '%', better: 'higher' },
  },
  headline:
    'Total accuracy (%) across all 10 RealUnify tasks (six Understanding Enhances Generation and four Generation Enhances Understanding tasks) from Table 2 of arXiv:2509.24897 under direct and stepwise evaluation settings, with group averages and per-task scores in parts. Higher is better. Nano Banana maps to gemini-2.5-flash-image-preview per Appendix B.1, size-unspecified Janus-Pro is guarded, and Table 3 single-direction specialist baselines are excluded.',
  aliases: {
    'gemini-2.5-flash-image-preview': 'gemini-2-5-flash-image-preview-nano-banana',
    BAGEL: 'bagel',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /RealUnify/i.test(tbl.caption),
    );
    if (!t) throw new Error('realunify: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 14) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /^(Proprietary|Open-Source)/i.test(rawModel)) continue;
      const pairs = r.slice(1, 14).map(splitPair);
      const model = mapModel(rawModel);

      // Direct evaluation (left side of "direct / stepwise")
      const directVals = pairs.map((p) => p[0]);
      if (directVals.every((x) => x !== undefined)) {
        const v = directVals as number[];
        rows.push({
          model,
          setting: 'direct',
          score: v[12],
          metrics: {
            wk: v[0],
            cr: v[1],
            mr1: v[2],
            lr: v[3],
            sr: v[4],
            c2i: v[5],
            uegAvg: v[6],
            mr2: v[7],
            mt: v[8],
            af: v[9],
            cn: v[10],
            geuAvg: v[11],
          },
        });
      }

      // Stepwise evaluation (right side of "direct / stepwise", when all tasks are evaluated)
      const stepVals = pairs.map((p) => p[1]);
      if (stepVals.every((x) => x !== undefined)) {
        const v = stepVals as number[];
        rows.push({
          model,
          setting: 'stepwise',
          score: v[12],
          metrics: {
            wk: v[0],
            cr: v[1],
            mr1: v[2],
            lr: v[3],
            sr: v[4],
            c2i: v[5],
            uegAvg: v[6],
            mr2: v[7],
            mt: v[8],
            af: v[9],
            cn: v[10],
            geuAvg: v[11],
          },
        });
      }
    }
    // 12 direct + 8 complete stepwise = 20 rows
    if (rows.length !== 20) throw new Error(`realunify: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
