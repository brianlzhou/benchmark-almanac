// VisTW (NTU MIULab): Traditional Chinese multimodal benchmark for Taiwan academic subjects and cultural dialogues.
// Reads the live Markdown leaderboard in github.com/TMMMU-Benchmark/evaluation/README.md.
// Headline is VisTW-MCQ accuracy (%), with VisTW-Dialogue (0 to 10 judge score) stored as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://github.com/TMMMU-Benchmark/evaluation';
const FEED = 'https://raw.githubusercontent.com/TMMMU-Benchmark/evaluation/main/README.md';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const board: Leaderboard = {
  benchmark: 'vistw',
  url: PAGE,
  feed: FEED,
  terms: 'Public leaderboard table published by NTU MIULab in github.com/TMMMU-Benchmark/evaluation.',
  headline: 'VisTW-MCQ accuracy (%) across 4,769 Traditional Chinese exam questions, with VisTW-Dialogue (0 to 10) stored as a stat.',
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'gemini-2.0-flash-lite-preview-02-05': 'gemini-2-0-flash-lite',
    'mistral-small-3.1-24b-instruct-2503': 'mistral-small-3-1',
    'nova-lite-v1': 'amazon-nova-lite',
    'meta-llama-Llama-3.2-90B-Vision-Instruct-Turbo': 'llama-3-2-90b',
    'meta-llama-Llama-3.2-11B-Vision-Instruct-Turbo': 'llama-3-2-11b',
  },
  stats: {
    dialogue: { name: 'VisTW-Dialogue score (0 to 10)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const dateMatch = md.match(/VisTW Leaderboard \((\d{4})\/(\d{2})\/(\d{2})\)/i);
    const runDate = dateMatch ? `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}` : undefined;
    const rows: LeaderboardRow[] = [];
    for (const line of md.split(/\r?\n/)) {
      if (!line.startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 5) continue;
      const rawName = cells[0].replace(/^~~|~~$/g, '').trim();
      const mcq = Number(cells[1]);
      if (!rawName || /^model$/i.test(rawName) || /^-+$/.test(rawName) || !Number.isFinite(mcq)) continue;
      const dialogue = Number(cells[3]);
      let model = rawName;
      if (/^gemini-2\.0-flash-thinking-exp-1219$/i.test(rawName)) {
        model = 'gemini-2.0-flash-thinking-exp-1219 (dec-2024 experimental)';
      } else if (UNDATED_FAMILY.test(rawName)) {
        model = `${rawName} (snapshot unspecified)`;
      }
      rows.push({
        model,
        score: Math.round(mcq * 10000) / 100,
        ...(runDate ? { date: runDate } : {}),
        ...(Number.isFinite(dialogue) ? { metrics: { dialogue: Math.round(dialogue * 100) / 100 } } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`VisTW leaderboard returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
