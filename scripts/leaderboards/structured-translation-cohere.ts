// Structured Translation (Cohere) results from Table 1 (T0) of arXiv:2609.13916 (North Small Translate).
// Headline is the Structured translation accuracy (%). Models without a structured translation score in
// the table are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2609.13916';
const HTML = 'https://arxiv.org/html/2609.13916';

const board: Leaderboard = {
  benchmark: 'structured-translation-cohere',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 1)`,
  terms: PAPER_TERMS,
  aliases: {
    'Gemma 4 31b': 'gemma-4-31b-it',
    'Qwen 3.5 397B': 'qwen3-5-397b-a17b',
    'GLM 5.2': 'glm-5-2',
    'GPT-OSS 120B': 'gpt-oss-120b',
    'Mistral Large 3': 'mistral-large-3',
    'Command A Translate (2025)': 'command-a-translate',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) => g[0]?.[1]?.includes('Params') && g[0]?.[6]?.includes('Structured translation'),
    );
    if (!t) throw new Error('Cohere Structured Translation table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7 || !r[0] || !r[6]?.trim()) continue;
      let model = r[0].trim();
      let setting: string | undefined;
      if (/\(Agentic\)$/i.test(model)) {
        model = model.replace(/\s*\(Agentic\)$/i, '').trim();
        setting = 'Agentic';
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[6]),
      });
    }
    return checked(rows, 12);
  },
};
export default board;
