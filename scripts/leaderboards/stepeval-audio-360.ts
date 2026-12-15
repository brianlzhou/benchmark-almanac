// The source reports no overall percentage score. The headline is the plain mean of the 2 percentage parts, computed by this importer.
// StepEval-Audio-360 evaluates Chinese multi-turn spoken voice chat on 137 real-user prompts covering instruction following, reasoning and speech control.
// Table 5 of the benchmark-introducing Step-Audio paper reports human-evaluated Factuality (%), Relevance (%) and 1-to-5 Chat Score for 4 voice chat models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.11946';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'stepeval-audio-360',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.11946',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2502.11946 with robots.txt allowing HTML access.',
  aliases: {
    'GLM4-Voice': 'glm-4-voice-9b',
    'Qwen2-Audio': 'qwen2-audio-7b-instruct',
  },
  headline: 'Table 5 reports Factuality (%), Relevance (%) and 1-to-5 Chat Score without an overall percentage, so this is the plain mean of Factuality and Relevance while keeping Chat Score as a stat.',
  parts: {
    factuality: { name: 'Factuality', unit: '%', better: 'higher' },
    relevance: { name: 'Relevance', unit: '%', better: 'higher' },
  },
  stats: {
    chatScore: { name: 'Chat Score (1 to 5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.some((c) => /Factuality/.test(c)) && g[0]?.some((c) => /Relevance/.test(c)));
    if (!t) throw new Error('StepEval-Audio-360 Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').replace(/\s*\*+$/, '').trim();
      const factuality = num(r[1]);
      const relevance = num(r[2]);
      const chatScore = num(r[3]);
      if (!model || factuality === undefined || relevance === undefined) continue;
      const metrics: Record<string, number> = { factuality, relevance };
      if (chatScore !== undefined) metrics.chatScore = chatScore;
      rows.push({
        model,
        score: r2((factuality + relevance) / 2),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
