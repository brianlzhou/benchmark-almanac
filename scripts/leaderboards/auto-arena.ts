// Auto-Arena of LLMs (DAMO-NLP-SG): automated peer-battle LLM arena scored by Elo rating.
// Reads the live English results CSV from the official Auto-Arena/Leaderboard Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/Auto-Arena/Leaderboard';
const FEED = 'https://huggingface.co/spaces/Auto-Arena/Leaderboard/raw/main/src/results/auto-arena-llms-results-20241007.csv';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const board: Leaderboard = {
  benchmark: 'auto-arena',
  url: PAGE,
  feed: FEED,
  terms: 'Public leaderboard CSV hosted in the official Auto-Arena/Leaderboard Hugging Face Space.',
  stats: {
    rank: { name: 'Publisher rank', better: 'lower' },
    priceOut: { name: 'Output token price', unit: 'usd-per-mtok', better: 'lower',
      note: 'Auto-Arena quotes USD per million output tokens in the English leaderboard.' },
  },
  aliases: {
    'GPT-4-turbo-0409': 'gpt-4-turbo-apr-2024',
    'meta-llama/Llama-3-70b-chat-hf': 'llama-3-70b',
    'google/gemma-2-27b-it': 'gemma-2-27b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    if (csv.length < 15) throw new Error(`Auto-Arena CSV has too few rows: ${csv.length}`);
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const rawCell = (r['Model'] ?? '').trim();
      const linkMatch = rawCell.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const rawName = (linkMatch ? linkMatch[1] : rawCell).trim();
      const score = Number(r['Score']);
      if (!rawName || !Number.isFinite(score)) continue;
      const bare = rawName.includes('/') ? rawName.slice(rawName.indexOf('/') + 1) : rawName;
      let model = rawName;
      if (/^gemini-1\.5-flash-exp-0827$/i.test(bare)) {
        model = 'gemini-1.5-flash-exp-0827 (aug-2024 experimental)';
      } else if (UNDATED_FAMILY.test(bare)) {
        model = `${rawName} (snapshot unspecified)`;
      }
      const openCell = (r['Open?'] ?? '').trim();
      const paramsMatch = (r['Params(B)'] ?? '').match(/^([\d.]+)\s*B?$/i);
      const params = paramsMatch ? Number(paramsMatch[1]) : undefined;
      const rank = Number(r['Rank']);
      if (!Number.isSafeInteger(rank) || rank < 1) throw new Error('Invalid Auto-Arena rank');
      // The Space's app.py selects the 20241007 CSV and defines Cost under its table.
      const price = (r['Cost'] ?? '').trim();
      if (price !== '-' && (!/^\d+(\.\d+)?$/.test(price) || !Number.isFinite(Number(price)))) {
        throw new Error('Unexpected Auto-Arena output token price');
      }
      rows.push({
        model,
        metrics: { rank, ...(price === '-' ? {} : { priceOut: Number(price) }) },
        score: Math.round(score * 100) / 100,
        date: '2024-10-07',
        ...(openCell === 'Yes' || openCell === 'No' ? { open: openCell === 'Yes' } : {}),
        ...(params !== undefined && Number.isFinite(params) && params > 0 ? { params } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Auto-Arena returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
