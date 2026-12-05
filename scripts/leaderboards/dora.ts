// DORA (arXiv:2605.11633, NeurIPS 2026 Oral): Disaster Operational Response Agent benchmark.
// Reads the DORA v1.0 (paper Table 4) leaderboard from the official GitHub README so all 13 frontier LLM agents
// and 2 tool-free VLM baselines are scored on the same v1.0 specification and evaluator.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://raw.githubusercontent.com/Junjue-Wang/DORA/master/README.md';
const PAGE = 'https://github.com/Junjue-Wang/DORA#leaderboard';

function parseCell(s: string): number | undefined {
  const cleaned = s.replace(/\*\*/g, '').replace(/[–—-]/g, (m) => (m === '-' ? '-' : '')).trim();
  if (!cleaned || cleaned === '-') return undefined;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

const board: Leaderboard = {
  benchmark: 'dora',
  url: PAGE,
  feed: `${FEED} (DORA v1.0 Table 4)`,
  terms: 'Official DORA GitHub repository (Apache-2.0) publishes the v1.0 leaderboard table in README.md.',
  notModels: /^Gold Trajectory$/i,
  aliases: {
    'Gemini-3.0-Flash': 'gemini-3-flash',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
    'MiMo-V2-Pro': 'mimo-v2-pro',
    'Grok-4.1-Fast': 'grok-4-1-fast',
    'Claude-Sonnet-4.6': 'claude-sonnet-4-6',
    'Gemma-4-31B': 'gemma-4-31b-it',
    'MiniMax-M2.7': 'minimax-m2-7',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'GPT-5.4': 'gpt-5-4',
    'Step-3.5-Flash': 'step-3-5-flash',
    'GPT-5.4-Nano': 'gpt-5-4-nano',
    'GPT-OSS-120B': 'gpt-oss-120b',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b-instruct',
  },
  parts: {
    t1Perception: { name: 'T1 Disaster Perception and Assessment', unit: '%', better: 'higher' },
    t2Spatial: { name: 'T2 Spatial Relational Analysis', unit: '%', better: 'higher' },
    t3Planning: { name: 'T3 Disaster Operational Planning', unit: '%', better: 'higher' },
    t4Temporal: { name: 'T4 Temporal Evolution Reasoning', unit: '%', better: 'higher' },
    t5Synthesis: { name: 'T5 Multimodal Report Synthesis', unit: '%', better: 'higher' },
  },
  stats: {
    toolAnyOrder: { name: 'Tool-Any-Order accuracy', unit: '%', better: 'higher' },
    toolInOrder: { name: 'Tool-In-Order accuracy', unit: '%', better: 'higher' },
    toolExactMatch: { name: 'Tool-Exact-Match accuracy', unit: '%', better: 'higher' },
    parAcc: { name: 'Parameter accuracy', unit: '%', better: 'higher' },
    efficiency: { name: 'Trajectory efficiency', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const marker = md.indexOf('#### DORA v1.0');
    if (marker < 0) throw new Error('DORA v1.0 leaderboard section not found in README.md');
    const section = md.slice(marker);
    const lines = section.split('\n');

    const rows: LeaderboardRow[] = [];
    let inTable = false;
    for (const line of lines) {
      if (/^\|\s*Model\s*\|/.test(line)) {
        inTable = true;
        continue;
      }
      if (!inTable) continue;
      if (/^\|[\s:-]+\|/.test(line)) continue;
      if (!line.startsWith('|')) {
        if (rows.length) break;
        continue;
      }
      const cols = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cols.length < 13) continue;
      const rawModel = cols[0].replace(/\*\*/g, '').trim();
      const type = cols[1].trim();
      const avg = parseCell(cols[2]);
      if (!rawModel || avg === undefined) continue;

      const noTools = /\(w\/o tools\)/i.test(rawModel);
      const model = rawModel.replace(/\s*\(w\/o tools\)\s*/i, '').trim();
      const metrics: Record<string, number> = {};
      const keys = [
        ['t1Perception', cols[3]],
        ['t2Spatial', cols[4]],
        ['t3Planning', cols[5]],
        ['t4Temporal', cols[6]],
        ['t5Synthesis', cols[7]],
        ['toolAnyOrder', cols[8]],
        ['toolInOrder', cols[9]],
        ['toolExactMatch', cols[10]],
        ['parAcc', cols[11]],
        ['efficiency', cols[12]],
      ] as const;
      for (const [k, raw] of keys) {
        const v = parseCell(raw);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model,
        score: avg,
        ...(noTools ? { setting: 'Without tools' } : {}),
        ...(type === 'Open-source' ? { open: true } : type === 'Commercial' ? { open: false } : {}),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`DORA v1.0 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
