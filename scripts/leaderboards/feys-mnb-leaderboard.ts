// Fey's Multi-Needle & Behavior Leaderboard tests multi-needle retrieval and behavioral adherence up to 32K tokens.
// Reads fmnb-leaderboard-data.csv from the official Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/TheFey/MNB-Leaderboard';
const FEED = 'https://huggingface.co/spaces/TheFey/MNB-Leaderboard/raw/main/fmnb-leaderboard-data.csv';

const board: Leaderboard = {
  benchmark: 'feys-mnb-leaderboard',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Space published by TheFey with robots.txt permitting raw file reads.',
  parts: {
    ctx8k: { name: '8K context', group: 'Context length' },
    ctx16k: { name: '16K context', group: 'Context length' },
    ctx24k: { name: '24K context', group: 'Context length' },
    ctx32k: { name: '32K context', group: 'Context length' },
  },
  stats: {
    behavior: { name: 'Behavior score', unit: 'score', better: 'higher', note: 'Behavioral instruction adherence rating on a 0 to 10 scale.' },
  },
  aliases: {
    'mistralai/Mistral-Small-3.2-24B-Instruct-2506': 'mistral-small-3-2',
    'mistralai/Mistral-Nemo-Instruct-2407': 'mistral-nemo',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const records = parseCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of records) {
      const model = (r['author/model_name'] ?? '').trim();
      const score = Number(r.Score);
      if (!model || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, string][] = [
        ['8k 🪡', 'ctx8k'],
        ['16k 🪡', 'ctx16k'],
        ['24k 🪡', 'ctx24k'],
        ['32k 🪡', 'ctx32k'],
        ['Behavior', 'behavior'],
      ];
      for (const [col, key] of cols) {
        const raw = (r[col] ?? '').trim();
        if (!raw) continue;
        const v = Number(raw);
        if (Number.isFinite(v)) metrics[key] = v;
      }

      const sizeMatch = (r.Size ?? '').match(/(\d+(?:\.\d+)?)\s*B/i);
      const params = sizeMatch ? Number(sizeMatch[1]) : undefined;
      const link = (r['Model Link'] ?? '').trim();

      rows.push({
        model,
        score,
        open: true,
        ...(params && params > 0 ? { params } : {}),
        ...(link.startsWith('http') ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 20, 'Feys MNB Leaderboard');
  },
};

export default board;
