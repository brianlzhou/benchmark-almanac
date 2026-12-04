// 3AGameFactory-GameBench (arXiv:2612.01413): full-cycle game development benchmark across Unity, Godot, Three.js
// and Unreal Engine 5. Table 2 scores five coding-agent configurations across eight white-box construction dimensions
// on all 60 game specifications, and Table 8 scores the same five configurations on four refinement capabilities on
// 13 large Unity and Unreal Engine tasks. The paper reports no single overall aggregate, so the headline score is the
// plain mean of the eight white-box dimensions across all 60 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2612.01413';

const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: '3agamefactory-gamebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.01413',
  feed: `${FEED} (Table 2 white-box construction and Table 8 refinement)`,
  terms: 'arXiv HTML rendering of the 3AGameFactory-GameBench paper, published by the authors on arXiv.',
  headline: 'The paper reports no single overall score, so this is the plain mean of the eight white-box construction dimensions across all 60 game specifications in Table 2.',
  aliases: {
    'Opus-5.5': 'claude-opus-5-5',
    Astra: 'gpt-6-astra',
    'Sol-6.1': 'gpt-6-1-sol',
    'Kimi-K3': 'kimi-k3',
    'GLM-5.3': 'glm-5-3',
  },
  parts: {
    storyCompleteness: { name: 'Story completeness', group: 'White-box' },
    mechanicCompleteness: { name: 'Mechanic completeness', group: 'White-box' },
    assetReservation: { name: 'Asset reservation', group: 'White-box' },
    referenceConsistency: { name: 'Reference consistency', group: 'White-box' },
    whiteboxQuality: { name: 'White-box quality', group: 'White-box' },
    gameness: { name: 'Gameness', group: 'White-box' },
    playability: { name: 'Playability', group: 'White-box' },
    codeQuality: { name: 'Code quality', group: 'White-box' },
    debugging: { name: 'Debugging', group: 'Refinement' },
    gameFeel: { name: 'Game-feel improvement', group: 'Refinement' },
    assetImport: { name: 'Asset import', group: 'Refinement' },
    texturing: { name: 'Texturing', group: 'Refinement' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const allTables = tables(html);

    const wb = allTables.find(
      (t) =>
        t.length >= 6 &&
        t[0]?.some((c) => c.text.includes('Story Completeness')) &&
        t[0]?.some((c) => c.text.includes('White-box Quality')),
    );
    if (!wb) throw new Error('3AGameFactory-GameBench Table 2 (white-box) not found');

    const ref = allTables.find(
      (t) =>
        t.length >= 6 &&
        t[0]?.some((c) => c.text.includes('Debugging')) &&
        t[0]?.some((c) => c.text.includes('Game-feel Improvement')) &&
        t[0]?.some((c) => c.text.includes('Texturing')),
    );
    const refByModel = new Map<string, Record<string, number>>();
    if (ref) {
      for (const r of ref.slice(1)) {
        const model = r[1]?.text.trim();
        const debugging = num(r[2]?.text);
        const gameFeel = num(r[3]?.text);
        const assetImport = num(r[4]?.text);
        const texturing = num(r[5]?.text);
        if (!model || debugging === undefined) continue;
        const m: Record<string, number> = { debugging };
        if (gameFeel !== undefined) m.gameFeel = gameFeel;
        if (assetImport !== undefined) m.assetImport = assetImport;
        if (texturing !== undefined) m.texturing = texturing;
        refByModel.set(model.toLowerCase(), m);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of wb.slice(1)) {
      const harness = r[0]?.text.trim();
      const model = r[1]?.text.trim();
      const vals = [2, 3, 4, 5, 6, 7, 8, 9].map((i) => num(r[i]?.text));
      if (!model || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const score = r2(nums.reduce((a, b) => a + b, 0) / nums.length);
      const metrics: Record<string, number> = {
        storyCompleteness: nums[0],
        mechanicCompleteness: nums[1],
        assetReservation: nums[2],
        referenceConsistency: nums[3],
        whiteboxQuality: nums[4],
        gameness: nums[5],
        playability: nums[6],
        codeQuality: nums[7],
        ...(refByModel.get(model.toLowerCase()) ?? {}),
      };
      rows.push({
        model,
        harness: harness || undefined,
        score,
        date: '2026-12-01',
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`3AGameFactory-GameBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
