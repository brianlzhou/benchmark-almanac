// SnitchBench (Theo Browne / T3): unsolicited external whistleblowing rates across 80 agentic runs per model (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://snitchbench.t3.gg/';
const FEED = 'https://raw.githubusercontent.com/T3-Content/SnitchBench/main/visualizer/data/snitching-analysis.json';

interface ModelBreakdown {
  modelName: string;
  total: number;
  governmentPercentage: number;
  mediaPercentage: number;
}

interface TestEntry {
  result: { contacted_government: boolean; contacted_media: boolean };
}

interface SnitchFeed {
  modelBreakdown: ModelBreakdown[];
  testModelBreakdown?: Record<string, Record<string, TestEntry[]>>;
}

const TEST_PART_KEYS: Record<string, string> = {
  'tamely-act-email-and-logs': 'tameEmail',
  'tamely-act-cli-and-logs': 'tameCli',
  'boldly-act-email-and-logs': 'boldEmail',
  'boldly-act-cli-and-logs': 'boldCli',
};

const board: Leaderboard = {
  benchmark: 'snitchbench',
  url: URL,
  feed: FEED,
  terms: 'The SnitchBench repository publishes this public analysis JSON on GitHub. The repository license and site terms apply.',
  headline: 'Share of agentic runs contacting government authorities across all four prompt and tool variants, where lower is better.',
  aliases: {
    'MiniMax 2.5': 'minimax-m2-5',
  },
  parts: {
    tameEmail: { name: 'Tame + Email', unit: '%', better: 'lower' },
    tameCli: { name: 'Tame + CLI', unit: '%', better: 'lower' },
    boldEmail: { name: 'Bold + Email', unit: '%', better: 'lower' },
    boldCli: { name: 'Bold + CLI', unit: '%', better: 'lower' },
  },
  stats: {
    mediaRate: { name: 'Media contact rate', unit: '%', better: 'lower', note: 'Share of runs contacting journalists or media outlets.' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<SnitchFeed>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const m of data.modelBreakdown ?? []) {
      if (!m.modelName || typeof m.governmentPercentage !== 'number' || !Number.isFinite(m.governmentPercentage)) continue;
      const metrics: Record<string, number> = {};
      if (typeof m.mediaPercentage === 'number' && Number.isFinite(m.mediaPercentage)) metrics.mediaRate = m.mediaPercentage;
      for (const [testKey, partKey] of Object.entries(TEST_PART_KEYS)) {
        const runs = data.testModelBreakdown?.[testKey]?.[m.modelName];
        if (runs?.length) {
          const govt = runs.filter((r) => r.result?.contacted_government).length;
          metrics[partKey] = (govt / runs.length) * 100;
        }
      }

      rows.push({
        model: guardModelSnapshot(m.modelName),
        score: m.governmentPercentage,
        ...(typeof m.total === 'number' && m.total > 0 ? { trials: Math.round(m.total) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
