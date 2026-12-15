import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.20837';

const SUBTASK_COLS: [string, number][] = [
  ['relDist', 3],
  ['relSize', 4],
  ['relPosi', 5],
  ['absDist', 6],
  ['spatialScale', 7],
  ['roomToRoom', 8],
  ['routePlan', 9],
  ['sameDimen', 10],
  ['diffDimen', 11],
  ['diffAngle', 12],
  ['semToScene', 13],
  ['drawToScene', 14],
  ['funcSpec', 15],
  ['groupByUse', 16],
  ['optimUse', 17],
  ['compComple', 18],
  ['topoDepth', 19],
];

export default {
  benchmark: 'archsibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ArchSIBench (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY-NC-ND 4.0.`,
  aliases: {
    'LLaVA-1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b',
    'LLaVA-1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b',
    'LLaVA-1.6-34B': 'llava-v1-6-34b',
  },
  parts: {
    relDist: { name: 'Relative Distance', group: 'Perception' },
    relSize: { name: 'Relative Size', group: 'Perception' },
    relPosi: { name: 'Relative Position', group: 'Reasoning' },
    absDist: { name: 'Absolute Distance', group: 'Reasoning' },
    spatialScale: { name: 'Spatial Scale', group: 'Reasoning' },
    roomToRoom: { name: 'Room to Room', group: 'Navigation' },
    routePlan: { name: 'Route Planning', group: 'Navigation' },
    sameDimen: { name: 'Same Dimension', group: 'Transformation' },
    diffDimen: { name: 'Different Dimension', group: 'Transformation' },
    diffAngle: { name: 'Different Angle', group: 'Transformation' },
    semToScene: { name: 'Semantics to Scene', group: 'Transformation' },
    drawToScene: { name: 'Drawing to Scene', group: 'Transformation' },
    funcSpec: { name: 'Function Specification', group: 'Configuration' },
    groupByUse: { name: 'Grouping by Use', group: 'Configuration' },
    optimUse: { name: 'Optimal Use', group: 'Configuration' },
    compComple: { name: 'Component Completeness', group: 'Configuration' },
    topoDepth: { name: 'Topological Depth', group: 'Configuration' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figRe = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
    let figHtml = '';
    let fm: RegExpExecArray | null;
    while ((fm = figRe.exec(html))) {
      const capM = fm[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
      const cap = capM ? cleanLtxCell(capM[1]) : '';
      if (/Table 1\b/i.test(cap) && /ArchSIBench/i.test(cap)) {
        figHtml = fm[1];
        break;
      }
    }
    if (!figHtml) throw new Error('archsibench: Table 1 figure not found');

    const rows: LeaderboardRow[] = [];
    let isOpen: boolean | undefined;

    for (const tr of figHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
        cleanLtxCell(c[1]),
      );
      if (cells.length !== 20) continue;

      const raw = cells[0];
      if (!raw) continue;
      if (/^Proprietary\s+Models/i.test(raw)) {
        isOpen = false;
        continue;
      }
      if (/^Open-source\s+Models/i.test(raw)) {
        isOpen = true;
        continue;
      }
      if (isRefRow(raw) || /^Human\s+Level\b|^(?:Best|Worst)$/i.test(raw)) continue;

      const avg = firstNum(cells[2]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const [k, idx] of SUBTASK_COLS) {
        const v = firstNum(cells[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      if (Object.keys(metrics).length < 17) continue;

      const row: LeaderboardRow = {
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      };
      if (isOpen !== undefined) row.open = isOpen;
      rows.push(row);
    }

    if (rows.length < 27) throw new Error(`archsibench: expected >=27 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
