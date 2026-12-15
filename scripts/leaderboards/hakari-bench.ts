// HAKARI-Bench evaluates retrieval and reranking architectures across 551 compact multilingual tasks.
// Reads the official CSV export directly from the live Hugging Face Space app.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/hakari-bench/leaderboard';
const FEED = 'https://hakari-bench-leaderboard.hf.space/leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'hakari-bench',
  url: SPACE,
  feed: FEED,
  terms: 'MIT-licensed HAKARI-Bench Hugging Face Space CSV export, publicly accessible without authentication.',
  headline: 'Macro Mean retrieval score (%) across HAKARI-Bench multilingual suites, with Micro Mean and Borda Score in stats.',
  stats: {
    activeParameters: { name: 'Active parameters', unit: 'count' },
    totalParameters: { name: 'Total parameters', unit: 'count' },
    maxTokens: { name: 'Maximum tokens', unit: 'tokens' },
    microMean: { name: 'Micro Mean', unit: '%', better: 'higher' },
    bordaScore: { name: 'Borda Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const name = (r['Model Name'] ?? '').trim();
      const macro = Number(r['Macro Mean']);
      if (!name || !Number.isFinite(macro)) continue;
      const metrics: Record<string, number> = {};
      for (const [column, key] of [['Active Params', 'activeParameters'], ['Total Params', 'totalParameters'], ['Max Tokens', 'maxTokens']]) {
        const value = r[column]?.trim();
        if (value && /^\d+$/.test(value)) metrics[key] = Number(value);
      }
      const micro = Number(r['Micro Mean']);
      const borda = Number(r['Borda Score']);
      if (Number.isFinite(micro)) metrics.microMean = round(micro, 2);
      if (Number.isFinite(borda)) metrics.bordaScore = round(borda, 2);
      rows.push({
        model: name,
        score: round(macro, 2),
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`HAKARI-Bench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
