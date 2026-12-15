// LLM Thematic Generalization Benchmark v1 (Lech Mazur): average rank assigned to the true theme example
// among 8 candidates across 810 test files (1 is best, 8 is worst; lower is better).
// Reads the Markdown table in v1/README.md, matching thematic-generalization-v2.ts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const FEED = 'https://raw.githubusercontent.com/lechmazur/generalization/HEAD/v1/README.md';
const UNDATED = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]turbo)?|gpt[- ]?3[.]5[- ]?turbo|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2)$/i;

const board: Leaderboard = {
  benchmark: 'thematic-generalization-v1',
  url: 'https://github.com/lechmazur/generalization/tree/main/v1',
  feed: FEED,
  terms: 'Public results published in Lech Mazur’s project README on GitHub.',
  stats: {
    skipped: { name: 'Skipped test cases', unit: 'count', better: 'lower' },
  },
  aliases: {
    'Gemini 2.0 Flash Exp': 'gemini-2-0-flash-dec-2024',
    'Gemini 2.0 Flash Think Exp 01-21': 'gemini-2-0-flash-thinking-jan-2025',
    'Gemini 2.5 Pro Preview 05-06': 'gemini-2-5-pro-may-2025',
    'Qwen 3 235B A22B 25-07 Think': 'qwen3-235b-a22b-thinking-jul-2025',
    'Qwen 3 235B A22B 25-07 Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(FEED);
    const table = markdownTables(source).find((t) => t[0]?.join('|') === 'Rank|Model|Avg Rank|Skipped/Total');
    if (!table) throw new Error('Thematic Generalization v1 table not found');
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const raw = cells[1]?.trim();
      const score = Number(cells[2]?.trim());
      if (!raw || !Number.isFinite(score)) continue;
      let model = raw;
      let setting: string | undefined;
      const paren = model.match(/^(.+?)\s*\(([^()]+reasoning)\)$/i);
      if (paren) {
        model = paren[1].trim();
        setting = paren[2].trim();
      } else {
        const think = model.match(/^(.+?)\s+(Thinking\s+\d+K)$/i);
        if (think) {
          model = think[1].trim();
          setting = think[2].trim().toLowerCase();
        } else if (/^DeepSeek V3\.1 Non-Think$/i.test(model)) {
          model = 'DeepSeek-V3.1';
          setting = 'non-thinking';
        } else if (/^DeepSeek V3\.1 Reasoner$/i.test(model)) {
          model = 'DeepSeek-V3.1';
          setting = 'reasoning';
        }
      }
      if (UNDATED.test(model)) model = `${model} (snapshot unspecified)`;
      const skippedMatch = cells[3]?.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
      const metrics: Record<string, number> = {};
      if (skippedMatch) metrics.skipped = Number(skippedMatch[1]);
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`Thematic Generalization v1 expected >= 30 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
