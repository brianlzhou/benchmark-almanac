// Nanori evaluates Japanese text-to-speech pronunciation of official place, drug, and company names across 777 sentences.
// Reads the official composite pass rates, 95% confidence intervals, and four subset columns from Hugging Face.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://huggingface.co/datasets/fishaudio/nanori';
const FEED = 'https://huggingface.co/datasets/fishaudio/nanori/raw/main/results/leaderboard.json';

interface NanoriPayload {
  system_labels: Record<string, string>;
  systems_meta: Record<string, { kind?: string; date?: string }>;
  composite: {
    order: string[];
    systems: Record<
      string,
      {
        score: number;
        ci95?: [number, number];
        columns: Record<string, number>;
      }
    >;
  };
}

const board: Leaderboard = {
  benchmark: 'nanori',
  url: URL,
  feed: FEED,
  terms: 'Fish Audio publishes Nanori under CC BY 4.0 and Hugging Face robots.txt allows dataset reads.',
  parts: {
    places: { name: 'Places', note: 'Population and ridership weighted pass rate over 210 Japanese place names.' },
    drugsPre2026: { name: 'Drugs listed before 2026', note: 'Pass rate over 120 drug names listed before 2026.' },
    drugsNew2026: { name: 'Drugs new in 2026', note: 'Pass rate over 107 drug names newly listed in 2026.' },
    companies: { name: 'Companies', note: 'Pass rate over 150 Japanese company names.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<NanoriPayload>(FEED);
    const order = data.composite?.order;
    if (!Array.isArray(order) || order.length < 10) throw new Error('Incomplete Nanori composite leaderboard');

    const rows: LeaderboardRow[] = order.map((key) => {
      const label = data.system_labels?.[key];
      const entry = data.composite.systems?.[key];
      const meta = data.systems_meta?.[key];
      if (!label || !entry || !Number.isFinite(entry.score)) {
        throw new Error(`Missing Nanori entry for ${key}`);
      }
      const cols = entry.columns ?? {};
      const places = cols['JA-PLACE/headline_weighted'];
      const drugsPre2026 = cols['JA-DRUG/D-E'];
      const drugsNew2026 = cols['JA-DRUG/D-N'];
      const companies = cols['JA-COMPANY/all_150'];
      const metrics: Record<string, number> = {};
      if (Number.isFinite(places)) metrics.places = Number((places * 100).toFixed(2));
      if (Number.isFinite(drugsPre2026)) metrics.drugsPre2026 = Number((drugsPre2026 * 100).toFixed(2));
      if (Number.isFinite(drugsNew2026)) metrics.drugsNew2026 = Number((drugsNew2026 * 100).toFixed(2));
      if (Number.isFinite(companies)) metrics.companies = Number((companies * 100).toFixed(2));
      const dates = meta?.date?.match(/\d{4}-\d{2}-\d{2}/g);
      return {
        model: label,
        score: Number((entry.score * 100).toFixed(2)),
        low: entry.ci95 && Number.isFinite(entry.ci95[0]) ? Number((entry.ci95[0] * 100).toFixed(2)) : undefined,
        high: entry.ci95 && Number.isFinite(entry.ci95[1]) ? Number((entry.ci95[1] * 100).toFixed(2)) : undefined,
        open: meta?.kind === 'open weights' ? true : meta?.kind ? false : undefined,
        date: dates?.[dates.length - 1],
        metrics,
      };
    });
    return checked(rows, 10);
  },
};

export default board;
