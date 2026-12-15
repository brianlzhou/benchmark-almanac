import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.12436';

function mapModel(rawName: string, params: string): string {
  const name = cleanLtxCell(rawName);
  const p = cleanLtxCell(params);
  if (/^Qwen2\.5-VL$/i.test(name) && p === '3B') return 'Qwen2.5-VL-3B';
  if (/^Qwen2\.5-VL \(Baseline\)$/i.test(name) && p === '7B') return 'Qwen2.5-VL-7B';
  if (/^Qwen2-VL$/i.test(name) && p === '7B') return 'Qwen2-VL-7B-Instruct';
  if (/^Molmo$/i.test(name)) return 'Molmo-7B (variant unspecified)';
  if (/^LLaVA-Next$/i.test(name)) return 'LLaVA-NeXT-8B (variant unspecified)';
  if (/^SpaceMantis$/i.test(name)) return 'SpaceMantis-8B';
  if (/^RoboPoint$/i.test(name)) return 'RoboPoint-13B';
  if (/^RoboAfford-Qwen\+\+/i.test(name)) return 'RoboAfford-Qwen++ 7B';
  if (/^RoboAfford-Qwen$/i.test(name)) return 'RoboAfford-Qwen 7B';
  return guardSnapshot(name);
}

export default {
  benchmark: 'roboafford-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoboAfford-Eval (arXiv:${ARXIV}, Table III), licensed under CC BY 4.0.`,
  parts: {
    recognition: { name: 'Object Affordance Recognition', group: 'Affordance Tasks', unit: '%', better: 'higher' },
    prediction: { name: 'Object Affordance Prediction', group: 'Affordance Tasks', unit: '%', better: 'higher' },
    localization: { name: 'Spatial Affordance Localization', group: 'Affordance Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Average affordance accuracy (%) across Object Affordance Recognition, Object Affordance Prediction, and Spatial Affordance Localization in Table III of RoboAfford (arXiv:2511.12436), with each subtask in parts. Higher is better. Undated proprietary API snapshots (GPT-4o, Claude-3.5-Sonnet, Gemini-2.5-Flash, Gemini-2.5-Pro) and variant-unspecified Molmo-7B / LLaVA-NeXT-8B are guarded.',
  aliases: {
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /TABLE III:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /RoboAfford-Qwen/i.test(r.join(' '))),
    );
    if (!t) throw new Error('roboafford-eval: Table III not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const rawName = cleanLtxCell(r[1] ?? '');
      const params = cleanLtxCell(r[2] ?? '');
      if (!rawName || isRefRow(rawName)) continue;
      const rec = firstNum(r[3]);
      const pred = firstNum(r[4]);
      const loc = firstNum(r[5]);
      const avg = firstNum(r[6]);
      if (rec === undefined || pred === undefined || loc === undefined || avg === undefined) continue;
      const size = params.match(/^(\d+(?:\.\d+)?)B$/);
      const type = cleanLtxCell(r[0] ?? '');
      rows.push({
        model: mapModel(rawName, params),
        ...(size ? { params: Number(size[1]) } : {}),
        ...(/^(Open|Closed)-source Models$/.test(type) ? { open: type === 'Open-source Models' } : {}),
        score: avg,
        metrics: { recognition: rec, prediction: pred, localization: loc },
      });
    }
    if (rows.length !== 13) throw new Error(`roboafford-eval: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
