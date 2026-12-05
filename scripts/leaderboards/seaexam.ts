// The public Space exposes the leaderboard in its initial Gradio configuration.
// Its backing CSV is private. Read only the public SeaExam table, not SeaBench or their blend.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked, uncertain } from '../lib/boards/arxiv-span-tables.ts';
const FEED = 'https://seallms-llm-leaderboard-for-sea.hf.space/config';
const board: Leaderboard = {
  benchmark: 'seaexam',
  url: 'https://huggingface.co/spaces/SeaLLMs/SeaExam_leaderboard',
  feed: FEED,
  headline: 'Private-set average accuracy',
  terms: 'The authors expose these scores publicly in their Apache-2.0 Space. Robots rules allow this endpoint.',
  parts: {
    publicAverage: { name: 'Public-set average', unit: '%' },
    idPublic: { name: 'Indonesian public', unit: '%' },
    thPublic: { name: 'Thai public', unit: '%' },
    viPublic: { name: 'Vietnamese public', unit: '%' },
    idPrivate: { name: 'Indonesian private', unit: '%' },
    thPrivate: { name: 'Thai private', unit: '%' },
    viPrivate: { name: 'Vietnamese private', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ components: { props?: { value?: { headers?: string[]; data?: unknown[][] } } }[] }>(FEED);
    const table = data.components.map(c => c.props?.value).find(v =>
      v?.headers?.join('|') === 'R|Model|type|open?|#P(B)|avg-pub|avg-prv ⬇️|id-pub|th-pub|vi-pub|id-prv|th-prv|vi-prv');
    if (!table?.data?.length) throw new Error('SeaExam public configuration table changed');
    return checked(table.data.map(r => {
      if (typeof r[1] !== 'string' || typeof r[6] !== 'number') throw new Error('Invalid SeaExam model or score');
      const model = uncertain(text(r[1]));
      const metrics: Record<string, number> = {};
      for (const [i, key] of ['publicAverage','idPublic','thPublic','viPublic','idPrivate','thPrivate','viPrivate'].entries()) {
        const value = r[i === 0 ? 5 : i + 6];
        if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Invalid SeaExam ${key}`);
        metrics[key] = value;
      }
      return { model, score: r[6], metrics, open: r[3] === 'Y', ...(typeof r[4] === 'number' ? { params: r[4] } : {}) };
    }));
  },
};
export default board;
