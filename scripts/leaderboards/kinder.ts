import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Underlying models verified from Section IV of arXiv:2604.25788:
// LLMCon, VLMCon, LLMPlan, VLMPlan use GPT-5.2; VLA is a fine-tuned pi0.5 checkpoint (kept unmatched to avoid crediting base pi0.5).
const METHOD_MAP: Record<string, { model: string; harness?: string }> = {
  LLMCon: { model: 'GPT-5.2', harness: 'LLMCon' },
  VLMCon: { model: 'GPT-5.2', harness: 'VLMCon' },
  LLMPlan: { model: 'GPT-5.2', harness: 'LLMPlan' },
  VLMPlan: { model: 'GPT-5.2', harness: 'VLMPlan' },
  VLA: { model: 'pi0.5-Finetuned' },
};

const ENV_KEYS: Record<string, string> = {
  Motion2D: 'motion2d',
  StickButton2D: 'stickButton2d',
  DynObstruction2D: 'dynObstruction2d',
  DynPushPullHook2D: 'dynPushPullHook2d',
  BaseMotion3D: 'baseMotion3d',
  Transport3D: 'transport3d',
  Shelf3D: 'shelf3d',
  SweepIntoDrawer3D: 'sweepIntoDrawer3d',
};

const board: Leaderboard = {
  benchmark: 'kinder',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25788',
  feed: 'https://arxiv.org/html/2604.25788',
  terms: 'Table II from the KinDER paper (arXiv:2604.25788, CC BY 4.0).',
  headline: 'Mean task success rate (scaled to percentage) averaged across all eight representative Kinematic and Dynamic 2D/3D environments.',
  harnesses: 'system',
  parts: {
    motion2d: 'Motion2D',
    stickButton2d: 'StickButton2D',
    dynObstruction2d: 'DynObstruction2D',
    dynPushPullHook2d: 'DynPushPullHook2D',
    baseMotion3d: 'BaseMotion3D',
    transport3d: 'Transport3D',
    shelf3d: 'Shelf3D',
    sweepIntoDrawer3d: 'SweepIntoDrawer3D',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25788');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /TABLE\s+II\b/i.test(t.caption) && /Benchmark evaluations across representative/i.test(t.caption));
    if (!tbl) throw new Error('KinDER Table II not found');

    const methods = (tbl.rows[0] ?? []).slice(1).map((m) => m.trim());
    const envScores = new Map<string, Record<string, number>>();
    for (const m of methods) envScores.set(m, {});

    let curEnv = '';
    for (const r of tbl.rows.slice(1)) {
      const label = (r[0] ?? '').trim();
      const envMatch = Object.keys(ENV_KEYS).find((k) => label.startsWith(k));
      if (envMatch) {
        curEnv = ENV_KEYS[envMatch];
        continue;
      }
      if (/^SR\b/i.test(label) && curEnv) {
        for (let i = 0; i < methods.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) envScores.get(methods[i])![curEnv] = round(v * 100, 1);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const m of methods) {
      const metrics = envScores.get(m) ?? {};
      const vals = Object.values(metrics);
      if (vals.length < 8) continue;
      const mean = round(vals.reduce((a, b) => a + b, 0) / vals.length, 1);
      const info = METHOD_MAP[m] ?? { model: m };
      rows.push({
        model: info.model,
        ...(info.harness ? { harness: info.harness } : {}),
        score: mean,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
