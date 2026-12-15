// Multilingual IFEval: Qwen2.5 multilingual instruction-following evaluation tables from the Qwen2.5 release blog.
// Parses both 72B-class and 7B/14B-class multilingual tables on https://qwenlm.github.io/blog/qwen2.5-llm/ (12 models, %).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://qwenlm.github.io/blog/qwen2.5-llm/';

const board: Leaderboard = {
  benchmark: 'multilingual-ifeval',
  static: 'paper',
  url: PAGE,
  feed: PAGE,
  terms: 'Published by the Qwen team on the Qwen2.5 technical blog; source attribution applies.',
  aliases: {
    'GPT4o-mini': 'gpt-4o-mini',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Gemma-2-9B-Instruct': 'gemma-2-9b',
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
    'Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024',
    'Mistral-Nemo-Instruct-2407': 'mistral-nemo',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const t of tables(html)) {
      const targetRow = t.find((r) => /^IFEval\s*\(multilingual\)$/i.test(r[0]?.text ?? ''));
      if (!targetRow) continue;
      const header = t[0];
      if (!header || header.length !== targetRow.length) continue;
      for (let i = 1; i < header.length; i++) {
        const raw = header[i].text.trim();
        const score = num(targetRow[i]?.text);
        if (!raw || score === undefined) continue;
        const paramMatch = raw.match(/\((\d+(?:\.\d+)?)B\)\s*$/i);
        const model = raw.replace(/\s*\(\d+(?:\.\d+)?B\)\s*$/i, '').trim();
        if (seen.has(model.toLowerCase())) continue;
        seen.add(model.toLowerCase());
        rows.push({
          model,
          score,
          params: paramMatch ? Number(paramMatch[1]) : undefined,
          date: '2024-09-19',
        });
      }
    }
    return checked(rows, 10);
  },
};

export default board;
