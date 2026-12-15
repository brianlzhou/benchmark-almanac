// DramaBench: official leaderboard JSON at dramabench.pages.dev/web/data/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://dramabench.pages.dev/web/leaderboard.html';
const FEED = 'https://dramabench.pages.dev/web/data/leaderboard.json';

interface DramaEntry {
  model: string;
  model_id: string;
  avg_score?: number;
  dimension_scores?: Record<string, number>;
}

const DIM_MAP: [string, string][] = [
  ['Format Standards', 'format_standards'],
  ['Narrative Efficiency', 'narrative_efficiency'],
  ['Character Consistency', 'character_consistency'],
  ['Emotional Depth', 'emotional_depth'],
  ['Logic Consistency', 'logic_consistency'],
  ['Conflict Handling', 'conflict_handling'],
];

const board: Leaderboard = {
  benchmark: 'dramabench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard JSON published by the DramaBench authors on dramabench.pages.dev (robots.txt allows all paths). Retain attribution and follow upstream repository terms.',
  parts: {
    format_standards: { name: 'Format standards', group: 'Dimension' },
    narrative_efficiency: { name: 'Narrative efficiency', group: 'Dimension' },
    character_consistency: { name: 'Character consistency', group: 'Dimension' },
    emotional_depth: { name: 'Emotional depth', group: 'Dimension' },
    logic_consistency: { name: 'Logic consistency', group: 'Dimension' },
    conflict_handling: { name: 'Conflict handling', group: 'Dimension' },
  },
  stats: {
    format_standards_samples: { name: 'Format standards samples', unit: 'count' },
    narrative_efficiency_samples: { name: 'Narrative efficiency samples', unit: 'count' },
    character_consistency_samples: { name: 'Character consistency samples', unit: 'count' },
    emotional_depth_samples: { name: 'Emotional depth samples', unit: 'count' },
    logic_consistency_samples: { name: 'Logic consistency samples', unit: 'count' },
    conflict_handling_samples: { name: 'Conflict handling samples', unit: 'count' },
  },
  async fetch() {
    const data = await fetchJson<{ overall_rankings?: DramaEntry[]; dimension_details?: { model_id: string; dimension_id: string; samples: number }[] }>(FEED);
    const list = data.overall_rankings ?? [];
    if (!list.length) throw new Error('DramaBench: empty overall_rankings');

    const rows: LeaderboardRow[] = [];
    for (const e of list) {
      if (!e.model || typeof e.avg_score !== 'number') continue;
      const metrics: Record<string, number> = {};
      for (const [src, dst] of DIM_MAP) {
        const v = e.dimension_scores?.[src];
        const detail = data.dimension_details?.filter(d => d.model_id === e.model_id && d.dimension_id === dst);
        if (detail?.length === 1 && Number.isInteger(detail[0].samples)) metrics[dst + '_samples'] = detail[0].samples;
        if (typeof v === 'number') metrics[dst] = round(v, 4);
      }
      rows.push({
        model: guardSnapshot(e.model),
        score: round(e.avg_score, 4),
        metrics,
      });
    }
    if (!rows.length) throw new Error('DramaBench: no valid rows');
    return rows;
  },
};

export default board;
