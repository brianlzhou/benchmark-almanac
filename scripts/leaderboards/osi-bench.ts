// OSI-Bench (UCAS, ETH Zurich, and Microsoft Research Asia) full-benchmark results from Appendix
// Table 10 (T10) of arXiv:2512.19683. Reads the Closed-source Models and Open-source Models sections
// (skipping the tiny human-comparison subset). Headline is overall Avg. (%), with the nine relational,
// static metric, and dynamic metric subtasks kept in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2512.19683';
const HTML = 'https://arxiv.org/html/2512.19683';

const board: Leaderboard = {
  benchmark: 'osi-bench',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Appendix Table 10)`,
  terms: PAPER_TERMS,
  parts: {
    relDis: { name: 'Relative distance', group: 'Relational' },
    relDir: { name: 'Relative direction', group: 'Relational' },
    qualMotion: { name: 'Qualitative ego-motion', group: 'Relational' },
    objLoc: { name: 'Object 3D localization', group: 'Static metric' },
    absDis: { name: 'Absolute distance', group: 'Static metric' },
    depthCount: { name: 'Depth count', group: 'Static metric' },
    absDispl: { name: 'Absolute displacement', group: 'Dynamic metric' },
    absSpeed: { name: 'Absolute speed', group: 'Dynamic metric' },
    quanMotion: { name: 'Quantitative ego-motion', group: 'Dynamic metric' },
  },
  aliases: {
    'Gemini-2.5-Flash': 'gemini-2-5-flash-jun-2025',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'Claude-4-Sonnet': 'claude-sonnet-4',
    'Qwen3VL-2B-Instruct': 'qwen3-vl-2b-instruct',
    'Qwen3VL-4B-Instruct': 'qwen3-vl-4b-instruct',
    'Qwen3VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen3VL-32B-Instruct': 'qwen3-vl-32b-instruct',
    'Qwen3VL-30B-A3B-Instruct': 'qwen3-vl-30b-a3b-instruct',
    'LLaVA-Video-Qwen2-7B': 'llava-video-7b-qwen2',
    'LLaVA-Video-Qwen2-72B': 'llava-video-72b-qwen2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 40 && g[1]?.[0] === 'Methods' && g[1]?.[2] === 'Avg.' && g[0]?.[3] === 'Rel. Dis.',
    );
    if (!t) throw new Error('OSI-Bench full results table not found');
    const rows: LeaderboardRow[] = [];
    let inFull = false;
    for (const r of t.slice(2)) {
      const label = r[0]?.trim() ?? '';
      if (/^Closed-source Models$/i.test(label) || /^Open-source Models$/i.test(label)) {
        inFull = true;
        continue;
      }
      if (!inFull || r.length < 12 || !/^\d+(?:\.\d+)?$/.test(r[2]?.trim() ?? '')) continue;
      let model = label;
      let setting: string | undefined;
      if (/\(8f\)$/i.test(model)) {
        model = model.replace(/\s*\(8f\)$/i, '').trim();
        setting = '8 frames';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[2]),
        metrics: {
          relDis: numberCell(r[3]),
          relDir: numberCell(r[4]),
          qualMotion: numberCell(r[5]),
          objLoc: numberCell(r[6]),
          absDis: numberCell(r[7]),
          depthCount: numberCell(r[8]),
          absDispl: numberCell(r[9]),
          absSpeed: numberCell(r[10]),
          quanMotion: numberCell(r[11]),
        },
      });
    }
    return checked(rows, 30);
  },
};
export default board;
