import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.11025';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o-2024-11-20': 'GPT-4o (Nov 2024)',
  'Claude-Sonnet-4-20250514': 'Claude Sonnet 4',
  'Qwen-Max-VL-latest': 'Qwen-VL-Max',
  'Doubao-seed-1-6-flash-250615': 'Doubao-Seed-1.6-Flash',
  'MiniCPM-V2.6': 'MiniCPM-V-2.6',
  'Mimo-VL-7B-RL': 'MiMo-VL-7B-RL',
};

export default {
  benchmark: 'aircopbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AirCopBench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY-NC-ND 4.0.`,
  headline: 'Overall accuracy (%) across 14 collaborative aerial perception and decision-making task types on AirCopBench from Table 2, with per-task accuracies in parts.',
  parts: {
    sceneDesc: { name: 'Scene Description', group: 'Scene Understanding' },
    sceneComp: { name: 'Scene Comparison', group: 'Scene Understanding' },
    obsPost: { name: 'Observation Posture', group: 'Scene Understanding' },
    objRec: { name: 'Object Recognition', group: 'Object Understanding' },
    objCnt: { name: 'Object Counting', group: 'Object Understanding' },
    objGrnd: { name: 'Object Grounding', group: 'Object Understanding' },
    objMtch: { name: 'Object Matching', group: 'Object Understanding' },
    qualAss: { name: 'Quality Assessment', group: 'Perception Assessment' },
    usabAss: { name: 'Usability Assessment', group: 'Perception Assessment' },
    causAss: { name: 'Cause Assessment', group: 'Perception Assessment' },
    whenColl: { name: 'When to Collaborate', group: 'Collaborative Decision' },
    whatColl: { name: 'What to Collaborate', group: 'Collaborative Decision' },
    whoColl: { name: 'Who to Collaborate', group: 'Collaborative Decision' },
    whyColl: { name: 'Why to Collaborate', group: 'Collaborative Decision' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2:/i.test(x.caption) && /AirCopBench/i.test(x.caption));
    if (!t) throw new Error('aircopbench: Table 2 not found');

    const partKeys = [
      'sceneDesc', 'sceneComp', 'obsPost',
      'objRec', 'objCnt', 'objGrnd', 'objMtch',
      'qualAss', 'usabAss', 'causAss',
      'whenColl', 'whatColl', 'whoColl', 'whyColl',
    ];

    let section = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Baseline$/i.test(raw)) { section = 'baseline'; continue; }
      if (/^Proprietary Models/i.test(raw)) { section = 'prop'; continue; }
      if (/^Open-source Models/i.test(raw)) { section = 'open'; continue; }
      if (/^Fine-tuned Models/i.test(raw)) { section = 'ft'; continue; }
      if (/^Sim-to-Real/i.test(raw)) { section = 'sim2real'; continue; }
      if (section === 'baseline' || section === 'sim2real' || isRefRow(raw)) continue;

      const avg = firstNum(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[3 + i]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }
      // Keep fine-tuned models distinct from off-the-shelf base checkpoints.
      const model = section === 'ft'
        ? `${raw} (AirCopBench SFT)`
        : guardSnapshot(MODEL_MAP[raw] ?? raw);
      rows.push({ model, score: round(avg, 2), metrics });
    }
    if (rows.length < 20) throw new Error(`aircopbench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
