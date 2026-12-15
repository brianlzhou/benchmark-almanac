import { gunzipSync } from 'node:zlib';
import { round } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE_URL = 'https://arena.ai/blog/coding-agents-harness-tax';

interface FrontierPoint {
  model_label?: string;
  harness_label?: string;
  x?: number;
  y?: number;
}

interface FrontierChart {
  frontier?: {
    points?: FrontierPoint[];
  };
}

export default {
  benchmark: 'harnesstax',
  url: PAGE_URL,
  feed: PAGE_URL,
  terms:
    'Live interactive chart data published on the Arena.ai HarnessTax blog post (system-frontier SWE-bench Lite and Terminal-Bench 2 datasets).',
  harnesses: 'system',
  costPer: 'task',
  parts: {
    sweBenchLite: { name: 'SWE-bench Lite', group: 'Benchmarks', unit: '%', better: 'higher' },
    terminalBench2: { name: 'Terminal-Bench 2', group: 'Benchmarks', unit: '%', better: 'higher' },
  },
  stats: {
    sweCost: { name: 'SWE-bench Lite Cost per Rollout', unit: 'usd', better: 'lower' },
    tbCost: { name: 'Terminal-Bench 2 Cost per Rollout', unit: 'usd', better: 'lower' },
  },
  headline:
    'Mean task success rate (%) averaged equally across SWE-bench Lite and Terminal-Bench 2 for all 21 model and coding-agent harness combinations (Claude Code, Codex, and Pi) from the Arena.ai HarnessTax evaluation. Higher is better, and row-level cost reports mean USD per rollout across both benchmarks.',
  aliases: {
    'Claude Fable 5': 'claude-fable-5',
    'Claude Opus 4.8': 'claude-opus-4-8',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'GPT-5.6 Luna': 'gpt-5-6-luna',
    'Kimi K3': 'kimi-k3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(PAGE_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`harnesstax: HTTP ${res.status}`);
    const html = await res.text();

    let swePoints: FrontierPoint[] = [];
    let tbPoints: FrontierPoint[] = [];
    const re = /atob\(\\"([A-Za-z0-9+/=]{100,})\\"\)/g;
    const seen = new Set<string>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      let obj: Record<string, FrontierChart>;
      try {
        obj = JSON.parse(gunzipSync(Buffer.from(m[1], 'base64')).toString('utf8'));
      } catch {
        continue;
      }
      for (const [k, v] of Object.entries(obj)) {
        if (/system-frontier-swe\./.test(k) && v?.frontier?.points) swePoints = v.frontier.points;
        if (/system-frontier-tb\./.test(k) && v?.frontier?.points) tbPoints = v.frontier.points;
      }
    }

    if (swePoints.length === 0 || tbPoints.length === 0) {
      throw new Error(`harnesstax: missing frontier chart data (swe=${swePoints.length}, tb=${tbPoints.length})`);
    }

    const byKey = new Map<
      string,
      { model: string; harness: string; swe?: { y: number; x: number }; tb?: { y: number; x: number } }
    >();

    for (const p of swePoints) {
      if (!p.model_label || !p.harness_label || typeof p.y !== 'number' || typeof p.x !== 'number') continue;
      const key = `${p.model_label}::${p.harness_label}`;
      const rec = byKey.get(key) ?? { model: p.model_label, harness: p.harness_label };
      rec.swe = { y: p.y, x: p.x };
      byKey.set(key, rec);
    }
    for (const p of tbPoints) {
      if (!p.model_label || !p.harness_label || typeof p.y !== 'number' || typeof p.x !== 'number') continue;
      const key = `${p.model_label}::${p.harness_label}`;
      const rec = byKey.get(key) ?? { model: p.model_label, harness: p.harness_label };
      rec.tb = { y: p.y, x: p.x };
      byKey.set(key, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const rec of byKey.values()) {
      if (!rec.swe || !rec.tb) continue;
      const swePct = round(rec.swe.y * 100, 2);
      const tbPct = round(rec.tb.y * 100, 2);
      const meanPct = round((swePct + tbPct) / 2, 2);
      const sweCost = round(rec.swe.x, 4);
      const tbCost = round(rec.tb.x, 4);
      const meanCost = round((rec.swe.x + rec.tb.x) / 2, 4);
      rows.push({
        model: rec.model,
        harness: rec.harness,
        score: meanPct,
        cost: meanCost,
        metrics: {
          sweBenchLite: swePct,
          terminalBench2: tbPct,
          sweCost,
          tbCost,
        },
      });
    }
    if (rows.length < 15) throw new Error(`harnesstax: expected >=15 pairs, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
