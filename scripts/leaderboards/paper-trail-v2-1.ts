// Paper Trail v2.1 (Balise Research): 150 enterprise document questions over 9,832 NASA documents.
// Reads the static JSON feed at baliseresearch.com/paper-trail/data/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://baliseresearch.com/paper-trail/';
const FEED = 'https://baliseresearch.com/paper-trail/data/leaderboard.json';

interface PaperTrailSystem {
  model_name?: string;
  model?: string;
  harness_label?: string;
  harness?: string;
  content_system?: string;
  reasoning_effort?: string;
  open_weights?: boolean;
  score?: number;
  score_wrong_minus1?: number;
  by_kind?: Record<string, number>;
  hardcore?: number;
  open_split?: number;
  held_out?: number;
  cost_per_q_usd?: number;
  output_tokens_per_q?: number;
  median_s?: number;
  correct?: number;
  wrong?: number;
}

const board: Leaderboard = {
  benchmark: 'paper-trail-v2-1',
  url: PAGE,
  feed: FEED,
  terms: 'Public benchmark leaderboard published by Balise Research; source attribution applies.',
  harnesses: 'system',
  parts: {
    k1: { name: 'K1 Find', group: 'Question kind', unit: 'score' },
    k2: { name: 'K2 Clause', group: 'Question kind', unit: 'score' },
    k3: { name: 'K3 Count', group: 'Question kind', unit: 'score' },
    k4: { name: 'K4 Cross', group: 'Question kind', unit: 'score' },
    k5: { name: 'K5 Act', group: 'Question kind', unit: 'score' },
    hardcore: { name: 'Hard 11', group: 'Split', unit: 'score' },
    openSplit: { name: 'Open 25', group: 'Split', unit: 'score' },
    heldOut: { name: 'Held-out 125', group: 'Split', unit: 'score' },
  },
  stats: {
    standardScore: { name: 'Standard score', unit: 'score', better: 'higher', note: 'Rubric score without the minus-one penalty for wrong answers.' },
    medianTime: { name: 'Median time per question', unit: 'seconds', better: 'lower' },
    correct: { name: 'Correct answers', unit: 'count', better: 'higher' },
    wrong: { name: 'Wrong answers', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ as_of?: string; systems?: PaperTrailSystem[] }>(FEED);
    const systems = data.systems ?? [];
    if (!systems.length) throw new Error('Paper Trail v2.1 leaderboard.json has no systems');
    const date = data.as_of && /^\d{4}-\d{2}-\d{2}$/.test(data.as_of) ? data.as_of : undefined;
    const rows: LeaderboardRow[] = [];
    for (const s of systems) {
      const rawModel = (s.model_name ?? s.model ?? '').trim();
      const score = s.score_wrong_minus1;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const h = (s.harness_label ?? s.harness ?? '').trim();
      const cs = (s.content_system ?? '').trim();
      const harness = h && cs && !h.toLowerCase().includes(cs.toLowerCase()) ? `${h} (${cs})` : h || cs || undefined;
      const effort = s.reasoning_effort?.trim();
      const setting = effort && !/^(default|none|n\/a)$/i.test(effort) ? effort : undefined;
      const metrics: Record<string, number> = {};
      if (s.by_kind) {
        for (const k of ['1', '2', '3', '4', '5']) {
          const v = s.by_kind[k];
          if (typeof v === 'number' && Number.isFinite(v)) metrics[`k${k}`] = v;
        }
      }
      if (typeof s.hardcore === 'number' && Number.isFinite(s.hardcore)) metrics.hardcore = s.hardcore;
      if (typeof s.open_split === 'number' && Number.isFinite(s.open_split)) metrics.openSplit = s.open_split;
      if (typeof s.held_out === 'number' && Number.isFinite(s.held_out)) metrics.heldOut = s.held_out;
      if (typeof s.score === 'number' && Number.isFinite(s.score)) metrics.standardScore = s.score;
      if (typeof s.median_s === 'number' && Number.isFinite(s.median_s)) metrics.medianTime = s.median_s;
      if (typeof s.correct === 'number' && Number.isFinite(s.correct)) metrics.correct = s.correct;
      if (typeof s.wrong === 'number' && Number.isFinite(s.wrong)) metrics.wrong = s.wrong;
      rows.push({
        model: guardAmbiguousModel(rawModel, date),
        score,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(date ? { date } : {}),
        ...(typeof s.open_weights === 'boolean' ? { open: s.open_weights } : {}),
        ...(typeof s.cost_per_q_usd === 'number' && s.cost_per_q_usd > 0 ? { cost: s.cost_per_q_usd } : {}),
        ...(typeof s.output_tokens_per_q === 'number' && s.output_tokens_per_q > 0 ? { tokens: s.output_tokens_per_q } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Paper Trail v2.1 has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
