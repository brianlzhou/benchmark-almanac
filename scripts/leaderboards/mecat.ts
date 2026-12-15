// MECAT: official leaderboard JSON at nyd3001.github.io/mecat-demo/data/leaderboard.json.
// Combines MECAT-Caption and MECAT-QA DATE scores for every model evaluated on both tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://nyd3001.github.io/mecat-demo/leaderboard.html';
const FEED = 'https://nyd3001.github.io/mecat-demo/data/leaderboard.json';

interface MecatRow {
  model: string;
  is_api?: boolean;
  total_params_b?: number | null;
  score?: number;
  long?: number;
  short?: number;
  direct_perception?: number;
  sound_characteristics?: number;
  quality_assessment?: number;
  environment_reasoning?: number;
  inference_judgment?: number;
  application_context?: number;
}
interface MecatFeed {
  caption?: MecatRow[];
  qa?: MecatRow[];
}

const board: Leaderboard = {
  benchmark: 'mecat',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the MECAT authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of MECAT-Caption and MECAT-QA DATE scores for models evaluated on both tasks.',
  aliases: {
    'Inkling-Small-276B-A12B': 'inkling-small',
    'MiMo-V2.6-Pro-1020B-A42B': 'mimo-v2-6-pro',
    'MiMo-V2.6-Flash-309B-A15B': 'mimo-v2-6-flash',
    'MiMo-V2.5-310B-A15B': 'mimo-v2-5',
    'Audio-Flamingo-3-8B': 'audio-flamingo-3',
    'Phi-4-Multimodal-5.6B': 'phi-4-multimodal',
    'Kimi-Audio-7B': 'kimi-audio-7b-instruct',
  },
  parts: {
    caption: { name: 'MECAT-Caption', group: 'Task' },
    qa: { name: 'MECAT-QA', group: 'Task' },
    caption_long: { name: 'Long caption', group: 'Caption' },
    caption_short: { name: 'Short caption', group: 'Caption' },
    qa_direct_perception: { name: 'Direct perception', group: 'QA' },
    qa_sound_characteristics: { name: 'Sound characteristics', group: 'QA' },
    qa_quality_assessment: { name: 'Quality assessment', group: 'QA' },
    qa_environment_reasoning: { name: 'Environment reasoning', group: 'QA' },
    qa_inference_judgment: { name: 'Inference judgment', group: 'QA' },
    qa_application_context: { name: 'Application context', group: 'QA' },
  },
  async fetch() {
    const data = await fetchJson<MecatFeed>(FEED);
    const capList = data.caption ?? [];
    const qaByModel = new Map((data.qa ?? []).map((x) => [x.model, x]));
    if (!capList.length) throw new Error('MECAT: empty caption list');

    const rows: LeaderboardRow[] = [];
    for (const c of capList) {
      const q = qaByModel.get(c.model);
      if (!q || typeof c.score !== 'number' || typeof q.score !== 'number') continue;
      const metrics: Record<string, number> = {
        caption: c.score,
        qa: q.score,
      };
      if (typeof c.long === 'number') metrics.caption_long = c.long;
      if (typeof c.short === 'number') metrics.caption_short = c.short;
      if (typeof q.direct_perception === 'number') metrics.qa_direct_perception = q.direct_perception;
      if (typeof q.sound_characteristics === 'number') metrics.qa_sound_characteristics = q.sound_characteristics;
      if (typeof q.quality_assessment === 'number') metrics.qa_quality_assessment = q.quality_assessment;
      if (typeof q.environment_reasoning === 'number') metrics.qa_environment_reasoning = q.environment_reasoning;
      if (typeof q.inference_judgment === 'number') metrics.qa_inference_judgment = q.inference_judgment;
      if (typeof q.application_context === 'number') metrics.qa_application_context = q.application_context;

      rows.push({
        model: guardSnapshot(c.model),
        ...(typeof c.total_params_b === 'number' && c.total_params_b > 0 ? { params: c.total_params_b } : {}),
        score: round((c.score + q.score) / 2),
        metrics,
      });
    }
    if (!rows.length) throw new Error('MECAT: no paired caption+qa rows');
    return rows;
  },
};

export default board;
