import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxSpanTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.18119';

const board: Leaderboard = {
  benchmark: 'squirrel-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2601.18119)',
  headline: 'Mean Graph Match (GM) score (%) across Squirrel-Syntax and Squirrel-Semantic enterprise ETL SQL debugging splits (Table 2)',
  parts: {
    syntaxGm: { name: 'Syntax GM', group: 'Squirrel-Syntax', unit: '%', better: 'higher' },
    syntaxEm: { name: 'Syntax EM', group: 'Squirrel-Syntax', unit: '%', better: 'higher' },
    syntaxMb: { name: 'Syntax MB', group: 'Squirrel-Syntax', unit: '%', better: 'higher' },
    semanticGm: { name: 'Semantic GM', group: 'Squirrel-Semantic', unit: '%', better: 'higher' },
    semanticEm: { name: 'Semantic EM', group: 'Squirrel-Semantic', unit: '%', better: 'higher' },
    semanticMb: { name: 'Semantic MB', group: 'Squirrel-Semantic', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen-2.5-Instruct 7B': 'qwen2-5-7b',
    'Qwen-2.5-Coder 7B': 'qwen2-5-coder-7b-instruct',
    'Qwen-2.5-Coder 32B': 'qwen2-5-coder-32b-instruct',
    'Qwen-3-Instruct 235B': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen-3-Coder-Instruct 30B': 'qwen3-coder-30b-a3b-instruct',
    'Qwen-3-Coder-Instruct 480B': 'qwen3-coder-480b-a35b',
    'QwQ 32B': 'qwq-32b',
    'Seed-Coder-Instruct 8B': 'seed-coder-8b-instruct',
    'Deepseek-V3-0324': 'deepseek-v3-mar-2025',
    'Deepseek-V3.1': 'deepseek-v3-1',
    'Deepseek-R1-0528': 'deepseek-r1-may-2025',
    'Claude-4-Sonnet': 'claude-sonnet-4',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    'O1-preview': 'o1-preview',
    'O3-mini': 'o3-mini',
    'Doubao-Seed-1.6': 'doubao-seed-1-6',
    'Doubao-Seed-1.6-thinking': 'seed-1-6-thinking',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxSpanTables(html).find((t) => /Table 2\b/i.test(t.caption) && /Squirrel-Syntax/i.test(t.caption));
    if (!tbl) throw new Error('Squirrel Benchmark Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|Open Source|Closed Source|Comparison of different SFT)/i.test(raw)) continue;
      const synEm = firstNum(r[4]);
      const synGm = firstNum(r[5]);
      const synMb = firstNum(r[6]);
      const semEm = firstNum(r[7]);
      const semGm = firstNum(r[8]);
      const semMb = firstNum(r[9]);
      if (synGm === undefined || semGm === undefined) continue;

      const size = r[1]?.trim() ?? '';
      let model: string;
      if (/^\+/.test(raw)) {
        // SFT fine-tuned variants on Qwen-2.5-Coder-7B stay isolated in others
        model = `Qwen-2.5-Coder-7B ${raw}`;
      } else if (/^Deepseek-V3$/i.test(raw)) {
        // Appendix D.2 explicitly identifies DeepSeek-V3-0324
        model = 'Deepseek-V3-0324';
      } else if (/^Deepseek-R1$/i.test(raw)) {
        // Appendix D.2 explicitly identifies DeepSeek-R1-0528
        model = 'Deepseek-R1-0528';
      } else if (/^(Qwen-2\.5-|Qwen-3-|QwQ|Seed-Coder-Instruct|OmniSQL)/i.test(raw) && /^\d+B$/i.test(size)) {
        model = `${raw} ${size}`;
      } else {
        model = guardSnapshot(raw);
      }

      const metrics: Record<string, number> = {
        syntaxGm: synGm,
        semanticGm: semGm,
      };
      if (synEm !== undefined) metrics.syntaxEm = synEm;
      if (synMb !== undefined) metrics.syntaxMb = synMb;
      if (semEm !== undefined) metrics.semanticEm = semEm;
      if (semMb !== undefined) metrics.semanticMb = semMb;

      rows.push({
        model,
        score: round((synGm + semGm) / 2, 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
