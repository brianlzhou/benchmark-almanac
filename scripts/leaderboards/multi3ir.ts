// Multi3IR evaluates multimodal retrievers on implicit perspective coverage over open-ended Stack Exchange queries.
// Reads leaderboard.json from the official static Hugging Face Space, using HC@10 (%) as the primary highlighted metric.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/seokwon99/Multi3IR-Leaderboard';
const FEED = `${SPACE}/raw/main/leaderboard.json`;

interface Entry {
  model: string;
  url?: string;
  size?: string;
  method?: string;
  m?: number;
  training?: string;
  oracle?: boolean;
  scores?: Record<string, number | null>;
}

const board: Leaderboard = {
  benchmark: 'multi3ir',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space JSON file, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Headline perspective coverage HC@10 (%), with HC@5, HC@20, HC@100, nDCG@10, and Recall@10 in stats.',
  harnesses: 'system',
  stats: {
    hc5: { name: 'HC@5', unit: '%', better: 'higher' },
    hc20: { name: 'HC@20', unit: '%', better: 'higher' },
    hc100: { name: 'HC@100', unit: '%', better: 'higher' },
    ndcg10: { name: 'nDCG@10', unit: '%', better: 'higher' },
    recall10: { name: 'Recall@10', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Entry[]>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (r.oracle || /oracle/i.test(r.method ?? '')) continue;
      const hc10 = r.scores?.['HC@10'];
      if (!r.model || typeof hc10 !== 'number' || !Number.isFinite(hc10)) continue;

      const metrics: Record<string, number> = {};
      const add = (key: string, field: string) => {
        const v = r.scores?.[field];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = round(v * 100, 2);
      };
      add('hc5', 'HC@5');
      add('hc20', 'HC@20');
      add('hc100', 'HC@100');
      add('ndcg10', 'nDCG@10');
      add('recall10', 'Recall@10');

      const isFineTuned = Boolean(r.training && r.training !== '-');
      const isNonNaive = Boolean(r.method && r.method !== 'Naive');
      let harness: string | undefined;
      let setting: string | undefined;
      if (isFineTuned || isNonNaive) {
        const hParts: string[] = [];
        if (r.method) hParts.push(r.method);
        if (isFineTuned) hParts.push(r.training!);
        harness = hParts.join(' ');
        if (typeof r.m === 'number') setting = `m=${r.m}`;
      } else if (typeof r.m === 'number') {
        setting = `Naive, m=${r.m}`;
      }

      const sizeMatch = r.size?.match(/^(\d+(?:\.\d+)?)B$/i);
      const params = sizeMatch ? Number(sizeMatch[1]) : undefined;

      rows.push({
        model: r.model.trim(),
        harness,
        setting,
        score: round(hc10 * 100, 2),
        params,
        link: r.url?.trim() || undefined,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`Multi3IR row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
