import { cleanCell, round } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://hal.cs.princeton.edu/';

const HAL_BENCHMARKS = [
  { slug: 'assistantbench', key: 'assistantbench', name: 'AssistantBench' },
  { slug: 'corebench_hard', key: 'corebenchHard', name: 'CORE-Bench Hard' },
  { slug: 'gaia', key: 'gaia', name: 'GAIA' },
  { slug: 'online_mind2web', key: 'onlineMind2web', name: 'Online-Mind2Web' },
  { slug: 'scicode', key: 'scicode', name: 'SciCode' },
  { slug: 'scienceagentbench', key: 'scienceagentbench', name: 'ScienceAgentBench' },
  { slug: 'swebench_verified_mini', key: 'swebenchVerifiedMini', name: 'SWE-bench Verified Mini' },
  { slug: 'taubench_airline', key: 'taubenchAirline', name: 'TAU-bench Airline' },
  { slug: 'usaco', key: 'usaco', name: 'USACO' },
] as const;

function parseModelAndSetting(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  // Extract effort suffixes embedded before parenthetical release date, e.g. "GPT-5 Medium (August 2025)" or "Claude-3.7 Sonnet High (February 2025)"
  const m = s.match(/^(.+?)\s+(Low|Medium|High)\s*(\([^)]+\))?$/i);
  if (m) {
    const effort = m[2][0].toUpperCase() + m[2].slice(1).toLowerCase();
    const model = m[3] ? `${m[1].trim()} ${m[3]}` : m[1].trim();
    return { model, setting: effort };
  }
  return { model: s };
}

export default {
  benchmark: 'holistic-agent-leaderboard-hal',
  url: SITE,
  feed: SITE,
  terms:
    'Live benchmark leaderboard tables published by Princeton PLI Holistic Agent Leaderboard (HAL) across nine standardized agent evaluations.',
  costPer: 'run',
  parts: {
    assistantbench: { name: 'AssistantBench', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    corebenchHard: { name: 'CORE-Bench Hard', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    gaia: { name: 'GAIA', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    onlineMind2web: { name: 'Online-Mind2Web', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    scicode: { name: 'SciCode', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    scienceagentbench: { name: 'ScienceAgentBench', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    swebenchVerifiedMini: { name: 'SWE-bench Verified Mini', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    taubenchAirline: { name: 'TAU-bench Airline', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
    usaco: { name: 'USACO', group: 'Agent Benchmarks', unit: '%', better: 'higher' },
  },
  headline:
    'Macro-averaged accuracy (%) across all nine standardized HAL agent benchmarks (AssistantBench, CORE-Bench Hard, GAIA, Online-Mind2Web, SciCode, ScienceAgentBench, SWE-bench Verified Mini, TAU-bench Airline, and USACO), taking each model configuration best scaffold accuracy per benchmark and restricting to models evaluated across all nine benchmarks. Higher is better, and row-level cost reports summed API cost (USD) across the nine selected runs.',
  aliases: {
    'o3 (April 2025)': 'o3',
    'GPT-5 (August 2025)': 'gpt-5',
    'o4-mini (April 2025)': 'o4-mini',
    'GPT-4.1 (April 2025)': 'gpt-4-1',
    'Claude-3.7 Sonnet (February 2025)': 'claude-3-7-sonnet',
    'Gemini 2.0 Flash (February 2025)': 'gemini-2-0-flash-feb-2025',
    'DeepSeek V3 (March 2025)': 'deepseek-v3-mar-2025',
    'DeepSeek R1 (January 2025)': 'deepseek-r1',
    'DeepSeek R1 (May 2025)': 'deepseek-r1-may-2025',
    'Claude Opus 4.1 (August 2025)': 'claude-opus-4-1',
    'Claude Sonnet 4.5 (September 2025)': 'claude-sonnet-4-5',
    'Claude Haiku 4.5 (October 2025)': 'claude-haiku-4-5',
    'Claude Opus 4 (May 2025)': 'claude-opus-4',
    'Claude Sonnet 4 (May 2025)': 'claude-sonnet-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = await Promise.all(
      HAL_BENCHMARKS.map(async (b) => {
        const res = await fetch(`${SITE}${b.slug}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) throw new Error(`holistic-agent-leaderboard-hal: HTTP ${res.status} on /${b.slug}`);
        return { ...b, html: await res.text() };
      }),
    );

    const perModel = new Map<string, Map<string, { acc: number; cost?: number }>>();
    for (const page of pages) {
      const tbl = page.html.match(/<table[\s\S]*?<\/table>/i)?.[0];
      if (!tbl) throw new Error(`holistic-agent-leaderboard-hal: table missing on /${page.slug}`);
      const trs = [...tbl.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((r) =>
        [...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanCell(c[1])),
      );
      if (trs.length < 2) continue;
      const hdr = trs[0];
      const modelIdx = hdr.findIndex((c) => /^(?:Primary\s+Model|Models)\b/i.test(c));
      const accIdx = hdr.findIndex((c) => /^Accuracy\b/i.test(c));
      const costIdx = hdr.findIndex((c) => /^Cost\b/i.test(c));
      if (modelIdx < 0 || accIdx < 0) {
        throw new Error(`holistic-agent-leaderboard-hal: missing columns on /${page.slug}`);
      }
      for (const tr of trs.slice(1)) {
        const rawModel = tr[modelIdx];
        const accM = (tr[accIdx] || '').match(/(\d+(?:\.\d+)?)%/);
        if (!rawModel || !accM) continue;
        const acc = Number(accM[1]);
        const costM = costIdx >= 0 ? (tr[costIdx] || '').match(/\$(\d+(?:,\d+)*(?:\.\d+)?)/) : null;
        const cost = costM ? Number(costM[1].replace(/,/g, '')) : undefined;
        let map = perModel.get(rawModel);
        if (!map) {
          map = new Map();
          perModel.set(rawModel, map);
        }
        const cur = map.get(page.key);
        if (!cur || acc > cur.acc) map.set(page.key, { acc, cost });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, map] of perModel) {
      if (map.size !== HAL_BENCHMARKS.length) continue;
      const metrics: Record<string, number> = {};
      let sumAcc = 0;
      let sumCost = 0;
      let hasAllCosts = true;
      for (const b of HAL_BENCHMARKS) {
        const rec = map.get(b.key)!;
        metrics[b.key] = round(rec.acc, 2);
        sumAcc += rec.acc;
        if (rec.cost !== undefined) sumCost += rec.cost;
        else hasAllCosts = false;
      }
      const { model, setting } = parseModelAndSetting(rawModel);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round(sumAcc / HAL_BENCHMARKS.length, 2),
        ...(hasAllCosts ? { cost: round(sumCost, 2) } : {}),
        metrics,
      });
    }
    if (rows.length < 5) {
      throw new Error(`holistic-agent-leaderboard-hal: expected >=5 full-coverage models, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
