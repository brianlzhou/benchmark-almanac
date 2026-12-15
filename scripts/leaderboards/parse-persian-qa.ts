import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.01246';

function parseParseTable(rows: string[][]): Map<string, { en: number; fa: number }> {
  const out = new Map<string, { en: number; fa: number }>();
  let strategy = '';
  for (const r of rows) {
    const raw = r[0]?.trim() ?? '';
    if (!raw || /^Model$/i.test(raw)) continue;
    if (/^(Zero-Shot|Few-Shot|Chain-Of-Thought)$/i.test(raw)) {
      strategy = /^Chain-Of-Thought$/i.test(raw) ? 'Chain-of-Thought' : raw;
      continue;
    }
    if (!strategy) continue;
    const enVals = [1, 2, 3, 4, 5, 6].map((i) => firstNum(r[i]));
    const faVals = [7, 8, 9, 10, 11, 12].map((i) => firstNum(r[i]));
    if (enVals.some((v) => v === undefined) || faVals.some((v) => v === undefined)) continue;
    const en = round(((enVals as number[]).reduce((a, b) => a + b, 0) / 6) * 100, 2);
    const fa = round(((faVals as number[]).reduce((a, b) => a + b, 0) / 6) * 100, 2);
    out.set(`${raw}\u0000${strategy}`, { en, fa });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'parse-persian-qa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2602.01246)',
  headline: 'Mean Persian QA performance (%) across Boolean, Multi-choice, and Factoid tasks by prompting strategy (Tables 4 to 6, scaled from 0 to 1)',
  parts: {
    persianBool: { name: 'Boolean QA (Persian)', group: 'Persian Prompt', unit: '%', better: 'higher' },
    persianMcq: { name: 'Multi-choice QA (Persian)', group: 'Persian Prompt', unit: '%', better: 'higher' },
    persianFactoid: { name: 'Factoid QA (Persian)', group: 'Persian Prompt', unit: '%', better: 'higher' },
    englishAvg: { name: 'English Prompt Avg', group: 'English Prompt', unit: '%', better: 'higher' },
    englishBool: { name: 'Boolean QA (English)', group: 'English Prompt', unit: '%', better: 'higher' },
    englishMcq: { name: 'Multi-choice QA (English)', group: 'English Prompt', unit: '%', better: 'higher' },
    englishFactoid: { name: 'Factoid QA (English)', group: 'English Prompt', unit: '%', better: 'higher' },
  },
  aliases: {
    'Qwen 2.5 7b': 'qwen2-5-7b',
    'LLaMA 3 8B': 'llama-3-8b',
    'Gemma 2 27B': 'gemma-2-27b',
    'LLaMA 3 70B': 'llama-3-70b',
    'Qwen 2.5 72b': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /Table 4\./i.test(t.caption) && /Boolean QA/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5\./i.test(t.caption) && /Multi-choice QA/i.test(t.caption));
    const t6 = tables.find((t) => /Table 6\./i.test(t.caption) && /Factoid QA/i.test(t.caption));
    if (!t4 || !t5 || !t6) throw new Error('PARSE Tables 4 to 6 not found');

    const m4 = parseParseTable(t4.rows);
    const m5 = parseParseTable(t5.rows);
    const m6 = parseParseTable(t6.rows);

    const rows: LeaderboardRow[] = [];
    for (const [key, b] of m4) {
      const mcq = m5.get(key);
      const fac = m6.get(key);
      if (!mcq || !fac) continue;
      const [rawModel, setting] = key.split('\u0000');
      // Paper does not specify Mistral Small 3.0 vs 3.1 vs 3.2 for Mistral 24B
      const model = /^Mistral 24B$/i.test(rawModel) ? 'Mistral 24B (version unspecified)' : rawModel;
      const score = round((b.fa + mcq.fa + fac.fa) / 3, 2);
      const englishAvg = round((b.en + mcq.en + fac.en) / 3, 2);

      rows.push({
        model,
        setting,
        score,
        metrics: {
          persianBool: b.fa,
          persianMcq: mcq.fa,
          persianFactoid: fac.fa,
          englishAvg,
          englishBool: b.en,
          englishMcq: mcq.en,
          englishFactoid: fac.en,
        },
      });
    }
    return rows;
  },
};

export default board;
