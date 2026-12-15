// MIMIC Clinical Decision Making (MIMIC-CDM) evaluates diagnostic accuracy on MIMIC-IV abdominal cases.
// Reads the default interactive cdm split from data/leaderboards.json on the Apache-2.0 Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/MIMIC-CDM/leaderboard';
const FEED = 'https://huggingface.co/spaces/MIMIC-CDM/leaderboard/raw/main/data/leaderboards.json';

interface MimicEntry {
  model: string;
  average: number;
  params_b?: number;
  quantization_bits?: number;
  scores?: Record<string, number>;
}

interface MimicData {
  leaderboards: {
    cdm: MimicEntry[];
  };
}

const board: Leaderboard = {
  benchmark: 'mimic-cdm',
  url: URL,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space published by the MIMIC-CDM authors with robots.txt permitting raw file reads.',
  parts: {
    appendicitis: { name: 'Appendicitis', group: 'Pathology' },
    cholecystitis: { name: 'Cholecystitis', group: 'Pathology' },
    diverticulitis: { name: 'Diverticulitis', group: 'Pathology' },
    pancreatitis: { name: 'Pancreatitis', group: 'Pathology' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<MimicData>(FEED);
    const list = data.leaderboards?.cdm ?? [];
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      if (!r.model || !Number.isFinite(r.average)) continue;
      const metrics: Record<string, number> = {};
      for (const [src, dst] of [
        ['Appendicitis', 'appendicitis'],
        ['Cholecystitis', 'cholecystitis'],
        ['Diverticulitis', 'diverticulitis'],
        ['Pancreatitis', 'pancreatitis'],
      ] as const) {
        const v = r.scores?.[src];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[dst] = v;
      }
      const setting = r.quantization_bits ? `${r.quantization_bits}-bit` : undefined;
      rows.push({
        model: guardW4Snapshot(r.model),
        score: r.average,
        open: true,
        ...(setting ? { setting } : {}),
        ...(r.params_b && r.params_b > 0 ? { params: r.params_b } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 10, 'MIMIC-CDM');
  },
};

export default board;
