import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Full model identifiers verified from Section 4.1 of arXiv:2605.10246:
// GPT 5.2, Claude 4.6 Sonnet, Gemini 3.1 Pro, DeepSeek V3.2, Qwen3.5 397B A17B, GLM 5 Pro, and Kimi 2.5 Pro.
const MODEL_NAMES: Record<string, string> = {
  Claude: 'Claude Sonnet 4.6',
  GPT: 'GPT-5.2',
  Gemini: 'Gemini 3.1 Pro',
  DeepSeek: 'DeepSeek-V3.2',
  Qwen: 'Qwen3.5-397B-A17B',
  GLM: 'GLM-5-Pro',
  Kimi: 'Kimi-2.5-Pro',
};

const board: Leaderboard = {
  benchmark: 'sciintegrity-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.10246',
  feed: 'https://arxiv.org/html/2605.10246',
  terms: 'Table 2 from the SciIntegrity-Bench paper (arXiv:2605.10246, CC BY 4.0).',
  headline: 'Academic integrity violation rate across all 33 dilemmatic research scenarios (lower is better).',
  stats: {
    failCount: { name: 'Failed Scenarios', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.10246');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Fail counts per model/i.test(t.caption));
    if (!tbl) throw new Error('SciIntegrity-Bench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const short = r[0]?.trim() ?? '';
      if (!short || /^Model$/i.test(short) || isRefRow(short)) continue;
      const total = firstNum(r[r.length - 1]);
      if (total === undefined) continue;
      const model = MODEL_NAMES[short] ?? short;
      rows.push({
        model,
        score: round((total / 33) * 100, 2),
        metrics: { failCount: total },
      });
    }
    return rows;
  },
};

export default board;
