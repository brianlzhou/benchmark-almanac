// UReason (arXiv:2602.08336, EMNLP 2026 Outstanding Paper): Benchmarking Reasoning-to-Generation Alignment in
// Unified Multimodal Models. Reads the official JSON leaderboard from ureason.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://ureason.github.io/';
const FEED = 'https://ureason.github.io/static/data/leaderboard_data.json';

interface UReasonEntry {
  Model?: string;
  Setting?: string;
  Code_Acc?: string | number;
  Arithmetic_Acc?: string | number;
  Spatial_Acc?: string | number;
  Attribute_Acc?: string | number;
  Text_Acc?: string | number;
  Overall_Acc?: string | number;
}

const board: Leaderboard = {
  benchmark: 'ureason',
  url: PAGE,
  feed: FEED,
  terms: 'Official UReason project leaderboard JSON published by the authors on GitHub Pages.',
  parts: {
    code: { name: 'Code', unit: '%', better: 'higher' },
    arithmetic: { name: 'Arithmetic', unit: '%', better: 'higher' },
    spatial: { name: 'Spatial', unit: '%', better: 'higher' },
    attribute: { name: 'Attribute', unit: '%', better: 'higher' },
    text: { name: 'Text', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<UReasonEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const d of data) {
      const model = d.Model?.trim();
      const setting = d.Setting?.trim();
      const score = Number(d.Overall_Acc);
      if (!model || !Number.isFinite(score)) continue;

      const metrics: Record<string, number> = {};
      const fields = [
        ['code', d.Code_Acc],
        ['arithmetic', d.Arithmetic_Acc],
        ['spatial', d.Spatial_Acc],
        ['attribute', d.Attribute_Acc],
        ['text', d.Text_Acc],
      ] as const;
      for (const [k, raw] of fields) {
        const v = Number(raw);
        if (Number.isFinite(v)) metrics[k] = v;
      }

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`UReason parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
