import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2130.pdf';

// Agent scaffolds documented in Section 4 (lines 328-335) of the COIN EMNLP 2026 paper.
const MODEL_INFO: Record<string, { model: string; harness: string }> = {
  'Opus 4.6': { model: 'Claude Opus 4.6', harness: 'Claude Code' },
  'Sonnet 4.6': { model: 'Claude Sonnet 4.6', harness: 'Claude Code' },
  'GPT-5.4': { model: 'GPT-5.4', harness: 'Codex' },
  'GPT-5.4-mini': { model: 'GPT-5.4 mini', harness: 'Codex' },
  'Gemini 3.1 Pro': { model: 'Gemini 3.1 Pro', harness: 'Gemini CLI' },
  'Gemini 3 Flash': { model: 'Gemini 3 Flash', harness: 'Gemini CLI' },
  'GLM-5': { model: 'GLM-5', harness: 'Claude Code' },
  'DeepSeek-V3.2': { model: 'DeepSeek-V3.2', harness: 'Claude Code' },
};

interface TableMetrics {
  reachBase: number;
  reachTool: number;
  precBase: number;
  precTool: number;
  costBase: number;
  costTool: number;
}

function parseCoinTable(sec: string): Map<string, TableMetrics> {
  const out = new Map<string, TableMetrics>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(
      /(Opus 4\.6|Sonnet 4\.6|GPT-5\.4-mini|GPT-5\.4|Gemini 3\.1 Pro|Gemini 3 Flash|GLM-5|DeepSeek-V3\.2)\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+)±\d+\s+(\d+)±\d+/,
    );
    if (!m) continue;
    const key = cleanCell(m[1]);
    out.set(key, {
      reachBase: Number(m[2]),
      reachTool: Number(m[3]),
      precBase: Number(m[4]),
      precTool: Number(m[5]),
      costBase: Number(m[6]),
      costTool: Number(m[7]),
    });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'coin-code-reasoning',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2130/',
  feed: FEED,
  terms: 'Tables 3 and 4 from the COIN EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Target-weighted reachability rate (%) across all 137 OSS-Fuzz targets (70 C/C++ in Table 3 and 67 Go/JVM/Python/Rust in Table 4) under the base sandbox condition averaged over five runs, with total per-run API spend in cost.',
  harnesses: 'system',
  costPer: 'run',
  parts: {
    cppReach: { name: 'C/C++ Reach (70 targets)', unit: '%' },
    multiLangReach: { name: 'Multi-language Reach (67 targets)', unit: '%' },
  },
  stats: {
    cppToolReach: { name: 'C/C++ Coverage-Tool Reach', unit: '%', better: 'higher' },
    multiLangToolReach: { name: 'Multi-language Coverage-Tool Reach', unit: '%', better: 'higher' },
    cppPrecision: { name: 'C/C++ Base Precision', unit: '%', better: 'higher' },
    multiLangPrecision: { name: 'Multi-language Base Precision', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec3 = sliceBetween(text, /Table 3:\s*Per-model reach, precision, and total LLM/, /their local baselines already saturate/, 3500);
    const sec4 = sliceBetween(text, /Table 4:\s*Multi-language targeted reachability/, /either condition \(the maximum/, 3500);

    const cpp = parseCoinTable(sec3);
    const ml = parseCoinTable(sec4);
    if (cpp.size < 8 || ml.size < 8) {
      throw new Error(`COIN parse incomplete: cpp=${cpp.size}, ml=${ml.size}`);
    }

    const rows: LeaderboardRow[] = [];
    for (const [key, c] of cpp) {
      const m = ml.get(key);
      if (!m) throw new Error(`COIN missing multi-language row for ${key}`);
      const info = MODEL_INFO[key] ?? { model: guardSnapshot(key), harness: 'Unknown' };
      const overall = round((70 * c.reachBase + 67 * m.reachBase) / 137, 2);
      rows.push({
        model: info.model,
        harness: info.harness,
        score: overall,
        trials: 5,
        cost: c.costBase + m.costBase,
        metrics: {
          cppReach: c.reachBase,
          multiLangReach: m.reachBase,
          cppToolReach: c.reachTool,
          multiLangToolReach: m.reachTool,
          cppPrecision: c.precBase,
          multiLangPrecision: m.precBase,
        },
      });
    }
    return rows;
  },
};

export default board;
