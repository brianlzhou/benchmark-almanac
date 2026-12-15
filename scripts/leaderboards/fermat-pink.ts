// FERMAT-PINK evaluates faithful OCR of handwritten student math solutions with over-correction penalties.
// Reads the default Qwen3.8-27B judge tab from leaderboard.json on the official Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/CodeWorker/PINK-Leaderboard';
const FEED = 'https://huggingface.co/spaces/CodeWorker/PINK-Leaderboard/raw/main/leaderboard.json';

interface PinkRow {
  id: string;
  name: string;
  url?: string | null;
  type?: string;
  source?: string;
  params?: number | null;
  note?: string;
  pink: number;
  lo?: number;
  hi?: number;
  oc?: number;
  raw?: number;
}

interface PinkData {
  updated?: string;
  tabs: { id: string; label: string; rows: PinkRow[] }[];
}

const board: Leaderboard = {
  benchmark: 'fermat-pink',
  url: URL,
  feed: FEED,
  terms: 'BSD-3-Clause Hugging Face Space published by the PINK authors with robots.txt permitting raw file reads.',
  headline: 'PINK score on the primary Qwen3.8-27B judge tab expressed as a 0 to 100 percentage of oracle rubric credit.',
  stats: {
    overCorrection: { name: 'Over-correction rate', unit: '%', better: 'lower', note: 'Share of samples with at least one over-corrected rubric component.' },
    rawScore: { name: 'Raw score', unit: '%', better: 'higher', note: 'Rubric score relative to the oracle before over-correction penalties.' },
  },
  aliases: {
    'Llama-3.2-90B-Vision': 'llama-3-2-90b',
    'Llama-3.2-11B-Vision': 'llama-3-2-11b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<PinkData>(FEED);
    const tab = data.tabs?.find((t) => t.id === 'qwen3.8-27b') ?? data.tabs?.[0];
    if (!tab?.rows?.length) throw new Error('FERMAT-PINK: primary judge tab missing');

    const rows: LeaderboardRow[] = [];
    for (const r of tab.rows) {
      if (!r.name || !Number.isFinite(r.pink)) continue;
      const model = guardW4Snapshot(r.name);
      const score = round(r.pink * 100, 2);
      const low = Number.isFinite(r.lo) ? round(r.lo! * 100, 2) : undefined;
      const high = Number.isFinite(r.hi) ? round(r.hi! * 100, 2) : undefined;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(r.oc)) metrics.overCorrection = round(r.oc! * 100, 2);
      if (Number.isFinite(r.raw)) metrics.rawScore = round(r.raw! * 100, 2);

      const setting = r.note && /low reasoning effort/i.test(r.note) ? 'low' : undefined;
      const open = r.url?.includes('huggingface.co/') ? true : r.note === 'API' ? false : undefined;

      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(low !== undefined && high !== undefined ? { low, high } : {}),
        ...(r.params && r.params > 0 ? { params: r.params } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(r.url ? { link: r.url } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 15, 'FERMAT-PINK');
  },
};

export default board;
