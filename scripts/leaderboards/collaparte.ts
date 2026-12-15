import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.17541';

const BASE_MODELS: Record<string, { model: string; models?: string[] }> = {
  DP: { model: 'Diffusion Policy' },
  '\\pi_{0.5}': { model: 'pi0.5' },
  FastWAM: { model: 'FastWAM' },
  VPP2: { model: 'VPP2' },
  'Qwen + \\pi_{0.5}': { model: 'Qwen3.5-9B + pi0.5', models: ['Qwen3.5-9B', 'pi0.5'] },
};

function check(ok: unknown, msg = 'CollaParte paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `CollaParte unexpected rate: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'collaparte',
  static: 'paper',
  url: `${feed}#S4.T2`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Mean success rate across the four partner timing-shift conditions (Table 2: 1 to 2 s pause, 8 to 16 s pause, 0.5x speed, and 1.5x speed). Privileged oracle-gate and Oracle S2 rows are excluded.',
  parts: {
    original: { name: 'Original timing', unit: '%', note: 'Unperturbed partner timing, excluded from the perturbed mean.' },
    pause1to2s: { name: 'Pause 1 to 2 s', unit: '%', group: 'Timing shift' },
    pause8to16s: { name: 'Pause 8 to 16 s', unit: '%', group: 'Timing shift' },
    speed05x: { name: 'Speed 0.5x', unit: '%', group: 'Timing shift' },
    speed15x: { name: 'Speed 1.5x', unit: '%', group: 'Timing shift' },
  },
  stats: {
    pairedSuccess: { name: 'Paired success', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('CollaParte') && html.includes('Qwen3.5-9B'));
    const fig = /<figure\b[^>]*\bid="S4\.T2"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'CollaParte Table 2 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 28 && g[0].length === 8, `CollaParte Table 2 shape ${g.length}x${g[0]?.length}`);
    check(g[1].join('|') === 'Policy|Original|1–2 s|8–16 s|0.5\\times|1.5\\times|Pert. mean|Paired succ.');

    const rows: LeaderboardRow[] = [];
    let current: { model: string; models?: string[] } | null = null;
    let skipOracleBlock = false;
    for (let i = 2; i < g.length; i++) {
      const label = g[i][0].replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/g, '').replace(/\s+/g, ' ').trim();
      if (label === 'Monolithic' || label === 'Dual-system') {
        skipOracleBlock = false;
        continue;
      }
      if (label.startsWith('Oracle S2')) {
        skipOracleBlock = true;
        continue;
      }
      if (label.startsWith('+')) {
        if (skipOracleBlock || label === '+ oracle gate') continue;
        check(current, `CollaParte orphan variant: ${label}`);
        const harness = label.replace(/^\+\s*/, '').trim();
        const [original, pause1to2s, pause8to16s, speed05x, speed15x, score, pairedSuccess] = g[i].slice(1).map(num);
        const mean = (pause1to2s + pause8to16s + speed05x + speed15x) / 4;
        check(Math.abs(score - mean) <= 0.11, `CollaParte perturbed mean mismatch for ${current.model} + ${harness}`);
        rows.push({
          model: current.model,
          ...(current.models ? { models: current.models } : {}),
          harness,
          score,
          metrics: { original, pause1to2s, pause8to16s, speed05x, speed15x, pairedSuccess },
        });
        continue;
      }
      skipOracleBlock = false;
      const base = BASE_MODELS[label];
      check(base, `CollaParte unexpected policy row: ${label}`);
      current = base;
      const [original, pause1to2s, pause8to16s, speed05x, speed15x, score, pairedSuccess] = g[i].slice(1).map(num);
      const mean = (pause1to2s + pause8to16s + speed05x + speed15x) / 4;
      check(Math.abs(score - mean) <= 0.11, `CollaParte perturbed mean mismatch for ${base.model}`);
      rows.push({
        model: base.model,
        ...(base.models ? { models: base.models } : {}),
        score,
        metrics: { original, pause1to2s, pause8to16s, speed05x, speed15x, pairedSuccess },
      });
    }
    check(rows.length === 18, `CollaParte expected 18 rows, got ${rows.length}`);
    return checked(rows, 18);
  },
};

export default board;
