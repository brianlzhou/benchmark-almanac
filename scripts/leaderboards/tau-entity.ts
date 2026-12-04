// τ-Entity: Sierra's voice entity-capture benchmark (intake domain across 6 languages), published in
// Sierra's public S3 submissions bucket under voice_v2_domain_submissions (*_entity).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/manifest.json';

interface TauManifest {
  voice_v2_domain_submissions?: string[];
}

interface TauMeta {
  model_name: string;
  model_organization?: string;
  submitting_organization?: string;
  submission_date?: string;
  agent_provider?: string;
  notes?: string;
}

interface TauSubmission {
  frame: {
    benchmark_version?: string;
    trials?: unknown[];
  };
  summary: {
    complete?: boolean;
    score: number;
    scored_trials?: number;
    error_trials?: number;
    by_language?: Record<string, { score?: number }>;
  };
}

const round2 = (x: number) => Math.round(x * 100) / 100;

const board: Leaderboard = {
  benchmark: 'tau-entity',
  url: 'https://taubench.com/leaderboard?benchmark=voice&domain=intake',
  feed: `${FEED} (voice_v2_domain_submissions, voice-v2-entity)`,
  terms: 'The public source permits automated reading under robots.txt, subject to its license and attribution requirements.',
  aliases: {
    'grok-voice-think-fast-2.0': 'grok-voice-2',
  },
  stats: {
    scoredTrials: { name: 'Scored trials', unit: 'count' },
    errorTrials: { name: 'Error trials', unit: 'count', better: 'lower' },
  },
  parts: {
    language_en: { name: 'English', group: 'Language' },
    language_es: { name: 'Spanish', group: 'Language' },
    language_pt: { name: 'Portuguese', group: 'Language' },
    language_hi: { name: 'Hindi', group: 'Language' },
    language_zh: { name: 'Chinese', group: 'Language' },
    language_ko: { name: 'Korean', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const base = FEED.slice(0, FEED.lastIndexOf('/'));
    const manifest = await fetchJson<TauManifest>(FEED);
    const ids = (manifest.voice_v2_domain_submissions ?? []).filter((id) => id.endsWith('_entity'));
    const rows: LeaderboardRow[] = [];

    for (const id of ids) {
      const meta = await fetchJson<TauMeta>(`${base}/${id}/benchmark-metadata.json`);
      const sub = await fetchJson<TauSubmission>(`${base}/${id}/benchmark-submission.json`);
      if (sub.frame?.benchmark_version !== 'voice-v2-entity' || !sub.summary?.complete) continue;

      const metrics: Record<string, number> = {};
      for (const [lang, v] of Object.entries(sub.summary.by_language ?? {})) {
        if (typeof v?.score === 'number' && Number.isFinite(v.score)) {
          metrics[`language_${lang}`] = round2(v.score * 100);
        }
      }
      if (typeof sub.summary.scored_trials === 'number') metrics.scoredTrials = sub.summary.scored_trials;
      if (typeof sub.summary.error_trials === 'number') metrics.errorTrials = sub.summary.error_trials;

      const notes = meta.notes ?? '';
      const effort =
        notes.match(/at (high|medium|low) (?:reasoning|thinking)/i)?.[1]?.toLowerCase() ??
        notes.match(/intelligence level:\s*(high|medium|low)/i)?.[1]?.toLowerCase();

      rows.push({
        model: meta.model_name,
        submitter: meta.submitting_organization,
        agentOrg: meta.model_organization,
        harness: meta.agent_provider,
        setting: effort,
        score: round2(sub.summary.score * 100),
        date: meta.submission_date,
        trials: Array.isArray(sub.frame.trials) && sub.frame.trials.length > 0 ? sub.frame.trials.length : undefined,
        link: `${base}/${id}/benchmark-submission.json`,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No complete tau-Entity submissions found');
    return rows;
  },
};
export default board;
