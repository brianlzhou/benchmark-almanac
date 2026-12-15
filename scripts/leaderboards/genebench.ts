// GeneBench tests AI agents on 103 multi-stage genetics and quantitative biology data analysis problems.
// Reads Supplementary Table 2 from the official OpenAI GeneBench paper PDF, including 95% CIs,
// pass-rate regimes, average token counts, and mean repetitions per problem.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://cdn.openai.com/pdf/6dc7175d-d9e7-4b8d-96b8-48fe5798cd5b/oai_genebench_benchmark.pdf';

const board: Leaderboard = {
  benchmark: 'genebench',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'Public benchmark paper published by OpenAI at https://cdn.openai.com/pdf/6dc7175d-d9e7-4b8d-96b8-48fe5798cd5b/oai_genebench_benchmark.pdf.',
  stats: {
    pctZero: { name: 'Problems with 0% pass rate', unit: '%', better: 'lower' },
    pctLow: { name: 'Problems with >0% to 10% pass rate', unit: '%' },
    pctMid: { name: 'Problems with >10% to 50% pass rate', unit: '%' },
    pctHigh: { name: 'Problems with at least 50% pass rate', unit: '%', better: 'higher' },
    totalTokens: { name: 'Mean tokens per attempt', unit: 'tokens', better: 'lower' },
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('Model setting')[1]?.split('Supplementary Table 2:')[0];
    if (!block?.includes('GPT-5.5 Pro') || !block.includes('Gemini 3.1 Pro')) {
      throw new Error('GeneBench Supplementary Table 2 missing');
    }
    const rows: LeaderboardRow[] = [];
    const lines = block.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(
        /^\s*(.+?)\s+(\d+\.\d+)%\s+\[(\d+\.\d+),\s*(\d+\.\d+)\]\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+([\d.]+k|[–-])\s+(\d+\.\d+)\s+\d+\s+\d+\s*$/,
      );
      if (!m) continue;
      let rawName = m[1].trim();
      // Grok 4.20 (reasoning enabled) wraps "enabled)" onto the next line
      if (rawName.includes('(') && !rawName.includes(')') && lines[i + 1]?.trim().endsWith(')')) {
        rawName = `${rawName} ${lines[i + 1].trim()}`;
      }
      const settingMatch = rawName.match(/^(.+?)\s*\(([^)]+)\)$/);
      const model = settingMatch ? settingMatch[1].trim() : rawName;
      const setting = settingMatch ? settingMatch[2].trim() : undefined;
      const score = Number(m[2]);
      const low = Number(m[3]);
      const high = Number(m[4]);
      const metrics: Record<string, number> = {
        pctZero: Number(m[5]),
        pctLow: Number(m[6]),
        pctMid: Number(m[7]),
        pctHigh: Number(m[8]),
      };
      let tokens: number | undefined;
      if (m[9].endsWith('k')) {
        tokens = Math.round(Number(m[9].slice(0, -1)) * 1000);
        metrics.totalTokens = tokens;
      }
      rows.push({
        model,
        score,
        setting,
        low,
        high,
        trials: Math.round(Number(m[10])),
        ...(tokens === undefined ? {} : { tokens }),
        metrics,
      });
    }
    return checked(rows, 30);
  },
};

export default board;
