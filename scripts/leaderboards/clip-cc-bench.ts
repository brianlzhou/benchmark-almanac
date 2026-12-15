// CLIP-CC-Bench evaluates video-language models on paragraph-level descriptions of 90-second movie clips.
// Reads leaderboard.json from the live static Hugging Face Space, using Mean HM-CF (%) as headline score.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { isoDate, round } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/MINT-SDSU/CLIP-CC-Bench-Leaderboard';
const FEED = `${SPACE}/raw/main/leaderboard.json`;

interface JudgeScore {
  hm_cf?: number;
  coarse?: number;
  fine?: number;
}
interface Row {
  slug: string;
  display: string;
  params?: string;
  params_b?: number;
  borda?: number;
  mean_hm_cf: number;
  mean_coarse?: number;
  mean_fine?: number;
  evaluation_date?: string;
  per_judge?: Record<string, JudgeScore>;
}
interface Payload {
  rows: Row[];
}

// Guard shorthand names that would falsely match text-only LLMs or a different model generation in data/models.json.
const MODEL_NAME_MAP: Record<string, string> = {
  'Qwen2.5-72B': 'Qwen2.5-72B (VLM)',
  'Qwen2.5-32B': 'Qwen2.5-32B (VLM)',
  'MiniCPM-V': 'MiniCPM-V (8B)',
  VideoLLaMA3: 'VideoLLaMA3-7B',
  'LLaVA-OneVision': 'LLaVA-OneVision-7B',
  InternVL2: 'InternVL2-8B',
};

const JUDGES: [string, string, string][] = [
  ['gte-qwen2-7b', 'judgeGteQwen2', 'GTE-Qwen2-7B judge'],
  ['kalm', 'judgeKalm', 'KaLM judge'],
  ['nemo', 'judgeNemo', 'NeMo judge'],
  ['nv-embed', 'judgeNvEmbed', 'NV-Embed judge'],
  ['qwen3-8b', 'judgeQwen3', 'Qwen3-Embedding-8B judge'],
];

const board: Leaderboard = {
  benchmark: 'clip-cc-bench',
  url: SPACE,
  feed: FEED,
  terms: 'MIT-licensed Hugging Face Space, and Hugging Face robots.txt permits reading public raw files.',
  headline: 'Mean harmonic mean of coarse-grained and fine-grained semantic match (HM-CF, %) across five embedding judges, with coarse, fine, Borda count, and per-judge HM-CF in metrics.',
  parts: Object.fromEntries(JUDGES.map(([, key, name]) => [key, { name, group: 'Embedding judge' }])),
  stats: {
    meanCoarse: { name: 'Mean coarse semantic match', unit: '%', better: 'higher' },
    meanFine: { name: 'Mean fine-grained F1', unit: '%', better: 'higher' },
    borda: { name: 'Borda count', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<Payload>(FEED);
    const rows: LeaderboardRow[] = [];
    for (const r of data.rows) {
      if (!r.display || typeof r.mean_hm_cf !== 'number' || !Number.isFinite(r.mean_hm_cf)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.mean_coarse === 'number' && Number.isFinite(r.mean_coarse)) metrics.meanCoarse = round(r.mean_coarse * 100, 2);
      if (typeof r.mean_fine === 'number' && Number.isFinite(r.mean_fine)) metrics.meanFine = round(r.mean_fine * 100, 2);
      if (typeof r.borda === 'number' && Number.isFinite(r.borda)) metrics.borda = r.borda;
      for (const [jKey, mKey] of JUDGES) {
        const hm = r.per_judge?.[jKey]?.hm_cf;
        if (typeof hm === 'number' && Number.isFinite(hm)) metrics[mKey] = round(hm * 100, 2);
      }
      rows.push({
        model: MODEL_NAME_MAP[r.display] ?? r.display,
        score: round(r.mean_hm_cf * 100, 2),
        date: isoDate(r.evaluation_date),
        params: typeof r.params_b === 'number' && r.params_b > 0 ? r.params_b : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`CLIP-CC-Bench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
