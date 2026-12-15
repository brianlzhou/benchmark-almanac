// FormationEval evaluates LLMs on 505 petroleum geoscience and subsurface engineering MCQs.
// Reads leaderboard_data.json directly from the official CC-BY-4.0 Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/AlmazErmilov/FormationEval-Leaderboard';
const FEED = 'https://huggingface.co/spaces/AlmazErmilov/FormationEval-Leaderboard/raw/main/leaderboard_data.json';

interface FormationEntry {
  model: string;
  open_weight?: boolean;
  price_input?: number;
  price_output?: number;
  accuracy: number;
  easy?: number;
  medium?: number;
  hard?: number;
  drilling?: number;
  geophysics?: number;
  petroleum_geology?: number;
  petrophysics?: number;
  production?: number;
  reservoir?: number;
  sedimentology?: number;
}

const PART_KEYS: [keyof FormationEntry, string][] = [
  ['easy', 'easy'],
  ['medium', 'medium'],
  ['hard', 'hard'],
  ['drilling', 'drilling'],
  ['geophysics', 'geophysics'],
  ['petroleum_geology', 'petroleumGeology'],
  ['petrophysics', 'petrophysics'],
  ['production', 'production'],
  ['reservoir', 'reservoir'],
  ['sedimentology', 'sedimentology'],
];

const board: Leaderboard = {
  benchmark: 'formationeval',
  url: URL,
  feed: FEED,
  terms: 'CC-BY-4.0 Hugging Face Space published by Almaz Ermilov with robots.txt permitting raw file reads.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
    drilling: { name: 'Drilling Engineering', group: 'Domain' },
    geophysics: { name: 'Geophysics', group: 'Domain' },
    petroleumGeology: { name: 'Petroleum Geology', group: 'Domain' },
    petrophysics: { name: 'Petrophysics', group: 'Domain' },
    production: { name: 'Production Engineering', group: 'Domain' },
    reservoir: { name: 'Reservoir Engineering', group: 'Domain' },
    sedimentology: { name: 'Sedimentology', group: 'Domain' },
  },
  stats: {
    priceIn: { name: 'Input price', unit: 'usd-per-mtok', better: 'lower' },
    priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
  },
  aliases: {
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'mistral-small-3.2-24b-instruct': 'mistral-small-3-2',
    'mistral-small-24b-instruct-2501': 'mistral-small-3',
    'ministral-14b-2512': 'ministral-3-14b',
    'ministral-3b-2512': 'ministral-3-3b-instruct',
    'ministral-8b-2512': 'ministral-3-8b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ models: FormationEntry[] }>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const m of data.models ?? []) {
      if (!m.model || !Number.isFinite(m.accuracy)) continue;
      let rawName = m.model.trim();
      let setting: string | undefined;
      if (/^o3-mini-high$/i.test(rawName)) {
        rawName = 'o3-mini';
        setting = 'high';
      }
      const model = guardW4Snapshot(rawName);
      const metrics: Record<string, number> = {};
      for (const [src, dst] of PART_KEYS) {
        const v = m[src];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      if (typeof m.price_input === 'number' && Number.isFinite(m.price_input) && m.price_input > 0) {
        metrics.priceIn = m.price_input;
      }
      if (typeof m.price_output === 'number' && Number.isFinite(m.price_output) && m.price_output > 0) {
        metrics.priceOut = m.price_output;
      }
      rows.push({
        model,
        score: m.accuracy,
        ...(setting ? { setting } : {}),
        ...(typeof m.open_weight === 'boolean' ? { open: m.open_weight } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 40, 'FormationEval');
  },
};

export default board;
