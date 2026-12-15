// VocSim evaluates frozen zero-shot audio representation models across 19 speech, animal vocalization, and environmental sound corpora.
// Reads per-configuration JSON files from the backing Hugging Face dataset vocsim/leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { encodeHfPath, listHfDatasetFiles, mapLimit } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/vocsim/VocSim';
const DS = 'vocsim/leaderboard';
const FEED = `https://huggingface.co/api/datasets/${DS}/tree/main?recursive=true`;

interface Entry {
  Model?: string;
  'P@1 ↑'?: number | null;
  'P@5 ↑'?: number | null;
  'CSCF ↓'?: number | null;
  'Clustering Purity ↑'?: number | null;
  'Avian Accuracy ↑'?: number | null;
  Pooling?: string;
  PCA?: string;
  Distance?: string;
  Link?: string;
  License?: string;
}

const board: Leaderboard = {
  benchmark: 'vocsim',
  url: SPACE,
  feed: FEED,
  terms: 'Apache-2.0 Hugging Face Space and public dataset vocsim/leaderboard, permitted under Hugging Face robots.txt.',
  headline: 'Primary Precision@1 (P@1, %) across VocSim zero-shot audio similarity benchmarks, with P@5, CSCF, Clustering Purity, and Avian Accuracy in metrics.',
  stats: {
    pAt5: { name: 'Precision@5 (P@5)', unit: '%', better: 'higher' },
    cscf: { name: 'Global separation error (CSCF)', unit: 'score', better: 'lower' },
    clusteringPurity: { name: 'Clustering Purity', unit: '%', better: 'higher' },
    avianAccuracy: { name: 'Avian Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const files = await listHfDatasetFiles(DS, '.json');
    const loaded = await mapLimit(files, 8, async (path) => {
      const url = `https://huggingface.co/datasets/${DS}/raw/main/${encodeHfPath(path)}`;
      return fetchJson<Entry>(url);
    });

    const rows: LeaderboardRow[] = [];
    for (const r of loaded) {
      const rawName = (r.Model ?? '').trim();
      const p1 = r['P@1 ↑'];
      if (!rawName || typeof p1 !== 'number' || !Number.isFinite(p1)) continue;

      // Credit frozen stock openai/whisper-large-v3 representations (excluding bioacoustic fine-tunes like WhisperSeg)
      // to whisper-large-v3 with pooling/PCA/distance recorded in setting.
      const link = r.Link?.trim() || undefined;
      const isStockWhisperV3 =
        link === 'https://huggingface.co/openai/whisper-large-v3' && !/whisperseg/i.test(rawName);
      const model = isStockWhisperV3 ? 'whisper-large-v3' : rawName;

      const settingParts: string[] = [];
      if (isStockWhisperV3) {
        if (r.Pooling && r.Pooling !== 'None') settingParts.push(r.Pooling);
        if (r.PCA && r.PCA !== 'None') settingParts.push(r.PCA);
        if (r.Distance && r.Distance !== 'None') settingParts.push(r.Distance);
      }
      const setting = settingParts.length ? settingParts.join(', ') : undefined;

      const metrics: Record<string, number> = {};
      const add = (key: string, v: number | null | undefined) => {
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = v;
      };
      add('pAt5', r['P@5 ↑']);
      add('cscf', r['CSCF ↓']);
      add('clusteringPurity', r['Clustering Purity ↑']);
      add('avianAccuracy', r['Avian Accuracy ↑']);

      rows.push({
        model,
        setting,
        score: p1,
        license: r.License?.trim() || undefined,
        link: link && !link.includes('XXXX.XXXXX') ? link : undefined,
        metrics,
      });
    }
    if (rows.length < 50) throw new Error(`VocSim row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
