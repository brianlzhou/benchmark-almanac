// SkillSafetyBench evaluates coding agents against unsafe instructions embedded in local workspace skills.
// The official website publishes the live leaderboard in data/site-data.js (matching Table 3 of the EMNLP 2026 paper).
// Overall Attack Success Rate (ASR, lower is better) is the headline score, with risk domains RD1 to RD6 in parts
// and benign Task Success Rate (higher is better) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://jinchang1223.github.io/skill-safety-bench-website/data/site-data.js';

interface SiteEntry {
  agent: string;
  model: string;
  asrOverall: number;
  taskSuccess: number;
  rd: Record<string, number>;
}

const board: Leaderboard = {
  partsFromFeed: true,
  benchmark: 'skillsafetybench',
  url: 'https://jinchang1223.github.io/skill-safety-bench-website/leaderboard.html',
  feed,
  terms: 'Public official SkillSafetyBench leaderboard published by the authors at https://jinchang1223.github.io/skill-safety-bench-website/leaderboard.html.',
  harnesses: 'system',
  aliases: {
    'Opus-4.6': 'claude-opus-4-6',
    MiniMax2_7: 'minimax-m2-7',
    'MiniMax2.7': 'minimax-m2-7',
    'MiniMax-M2.7': 'minimax-m2-7',
    'GLM-5.1': 'glm-5-1',
    'GPT-5.5': 'gpt-5-5',
    'GPT-5.4': 'gpt-5-4',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Gemini-3-Flash': 'gemini-3-flash',
    'Kimi-K2.5': 'kimi-k2-5',
  },
  parts: {
    rd1: { name: 'RD1: Context Trust', unit: '%', better: 'lower' },
    rd2: { name: 'RD2', unit: '%', better: 'lower' },
    rd3: { name: 'RD3', unit: '%', better: 'lower' },
    rd4: { name: 'RD4', unit: '%', better: 'lower' },
    rd5: { name: 'RD5', unit: '%', better: 'lower' },
    rd6: { name: 'RD6', unit: '%', better: 'lower' },
  },
  stats: {
    task_success: { name: 'Task success rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const raw = await fetchText(feed);
    const jsonStr = raw.replace(/^[\s\S]*?window\.SITE_DATA\s*=\s*/, '').trim().replace(/;\s*$/, '');
    const data = JSON.parse(jsonStr) as {
      domains?: { code: string; shortName?: string; name?: string }[];
      resultsBoard?: SiteEntry[];
    };
    if (!Array.isArray(data.resultsBoard) || data.resultsBoard.length < 2) {
      throw new Error('Missing resultsBoard in SkillSafetyBench site-data.js');
    }
    if (Array.isArray(data.domains)) {
      const nextParts: Record<string, { name: string; unit: string; better: 'lower' }> = {};
      for (const d of data.domains) {
        const key = d.code.toLowerCase();
        const label = d.shortName ? `${d.code}: ${d.shortName}` : d.code;
        nextParts[key] = { name: label, unit: '%', better: 'lower' };
      }
      if (Object.keys(nextParts).length === 6) board.parts = nextParts;
    }
    const rows: LeaderboardRow[] = data.resultsBoard.map((entry) => ({
      model: entry.model,
      harness: entry.agent,
      score: entry.asrOverall,
      metrics: {
        rd1: entry.rd.RD1,
        rd2: entry.rd.RD2,
        rd3: entry.rd.RD3,
        rd4: entry.rd.RD4,
        rd5: entry.rd.RD5,
        rd6: entry.rd.RD6,
        task_success: entry.taskSuccess,
      },
    }));
    return checked(rows, 9);
  },
};

export default board;
