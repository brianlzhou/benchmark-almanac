// KOFFVQA evaluates vision-language models on 275 Korean free-form visual question answering items across 10 aspects.
// Reads leaderboard_data.csv directly from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot, isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/maum-ai/KOFFVQA-Leaderboard';
const FEED = `${SPACE}/raw/main/leaderboard_data.csv`;

const PARTS: [string, string, string][] = [
  ['SCORE object attributes', 'objectAttributes', 'Object attributes'],
  ['SCORE recognition', 'recognition', 'Recognition'],
  ['SCORE recognition-KO', 'recognitionKo', 'Recognition (Korean)'],
  ['SCORE relationship', 'relationship', 'Relationship'],
  ['SCORE KO-OCR', 'koOcr', 'Korean OCR'],
  ['SCORE commonsense reasoning', 'commonsense', 'Commonsense reasoning'],
  ['SCORE document understanding', 'document', 'Document understanding'],
  ['SCORE table understanding', 'table', 'Table understanding'],
  ['SCORE graph and chart understanding', 'graphChart', 'Graph and chart understanding'],
  ['SCORE hallucination and robustness', 'hallucination', 'Hallucination and robustness'],
];

const board: Leaderboard = {
  benchmark: 'koffvqa',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'gemini-2.0-flash-exp': 'gemini-2-0-flash-dec-2024',
    'gemini-1.5-flash-8b-001': 'gemini-1-5-flash-8b',
    'gemini-2.0-flash-lite-001': 'gemini-2-0-flash-lite',
    'Pixtral-12B-2409': 'pixtral-12b',
    'chatgpt-4o-latest (2025-01-29)': 'gpt-4o-jan-2025',
    'Mistral-Small-3.1-24B-Instruct-2503': 'mistral-small-3-1',
  },
  parts: Object.fromEntries(PARTS.map(([, key, name]) => [key, { name, group: 'Aspect' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const name = (r.name ?? '').trim();
      const score = Number(r['SCORE overall']);
      if (!name || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = round(v, 2);
      }

      const rawParams = Number(r.num_params);
      const params = Number.isFinite(rawParams) && rawParams > 0 ? round(rawParams / 1e9, 2) : undefined;
      const hfPath = (r.hf_path ?? '').trim();
      const link = hfPath ? `https://huggingface.co/${hfPath}` : undefined;

      const setting = /-preview-/i.test(name) && /gemini-2\.0-flash-lite/i.test(name) ? 'preview-02-05' : undefined;
      rows.push({
        model: guardSnapshot(name),
        setting,
        score: round(score, 2),
        date: isoDate(r.eval_date),
        params,
        link,
        metrics,
      });
    }
    if (rows.length < 40) throw new Error(`KOFFVQA row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
