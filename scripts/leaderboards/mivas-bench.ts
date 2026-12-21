// MIVAS ranks voice agents by the percentage of tasks passed on all five trials. The page embeds cross-industry
// results, industry and difficulty breakdowns, pass@1, latency and hourly cost.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter, nextFlight, text } from '../lib/html.ts';

const feed = "https://research.getbluejay.ai/benchmarks/mivas/leaderboard";
type Metrics = Record<string, number | null>;
type Entry = { name: string; slug: string; runtime: string; model: string; by_industry: Record<string, { metrics: Metrics }>; cross_industry: { metrics: Metrics; by_difficulty: Record<string, Metrics> } };

const harnessURL = (slug: string) => new URL('/benchmarks/mivas/model-harnesses/' + slug, feed).href;

// A missing or renamed team must not fall back to a solo voice model.
function team(entries: Entry[], expected: Pick<Entry, 'slug' | 'name' | 'runtime' | 'model'>) {
  const matches = entries.filter(r => r.slug === expected.slug || r.name === expected.name || r.runtime === expected.runtime);
  const [row] = matches;
  if (matches.length !== 1 || row.slug !== expected.slug || row.name !== expected.name ||
      row.runtime !== expected.runtime || row.model !== expected.model)
    throw new Error('Changed MIVAS team: ' + expected.name);
  return row;
}

const board: Leaderboard = {
  benchmark: "mivas-bench",
  parts: {
    healthcare: { name: 'Healthcare', group: 'Industry' },
    legal: { name: 'Legal', group: 'Industry' },
    'customer-support': { name: 'Customer support', group: 'Industry' },
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: { combined: { name: 'Combined score', unit: '%', better: 'higher' }, passAt1: { name: 'Pass@1', unit: '%', better: 'higher' }, tools: { name: 'Tool success rate', unit: '%', better: 'higher' }, handoff: { name: 'Handoff success rate', unit: '%', better: 'higher' }, hangup_db: { name: 'Hang-up quality', unit: 'score', better: 'higher' }, prompt_adherence: { name: 'Prompt adherence', unit: 'score', better: 'higher', note: 'Auxiliary judge score on a 1 to 5 scale.' }, task_completion: { name: 'Task completion', unit: 'score', better: 'higher', note: 'Auxiliary judge score on a 1 to 5 scale.' }, premature_end: { name: 'Premature end rate', unit: '%', better: 'lower', note: 'Share of conversations flagged as ending prematurely by the auxiliary judge.' }, latency_ms: { name: 'Latency', unit: 'ms', better: 'lower' }, p90_latency_ms: { name: '90th percentile latency', unit: 'ms', better: 'lower' }, duration_s: { name: 'Duration', unit: 'seconds', better: 'lower' }, turns: { name: 'Turns', unit: 'count', better: 'lower' }, cost_per_hour_usd: { name: 'Cost per hour', unit: 'usd', better: 'lower' } },
  url: "https://research.getbluejay.ai/benchmarks/mivas/leaderboard",
  feed,
  terms: "Bluejay Labs publishes the leaderboard on its research site. No separate score license is stated. robots.txt allows the feed path.",
  async fetch() {
    const entries = jsonAfter<Entry[]>(nextFlight(await fetchText(feed)), '"environments":');
    if (entries.length < 14) throw new Error('Missing MIVAS model configurations');
    team(entries, {
      slug: 'openai-gpt-live-1.2-astra-medium', name: 'GPT-Live-1.2 (Astra: medium)',
      runtime: 'gpt-live-1@v1-2-astra63-medium', model: 'gpt-live-1.2 + gpt-6.3-astra',
    });
    const muse = team(entries, {
      slug: 'meta-muse-realtime-voice-ember-max', name: 'Muse Realtime Voice (Ember: max)',
      runtime: 'muse-realtime-voice@ember-max', model: 'muse-realtime-voice-1.0',
    });
    // The leaderboard omits Ember's version. Verify the backend on Bluejay's public harness page.
    const description = text(await fetchText(harnessURL(muse.slug), { redirect: 'error' }));
    const backend = 'muse-ember-1.1';
    if (!description.includes(`${muse.name} Speech-to-speech · ${muse.model} What the model is Meta ${muse.model} `) ||
        description.match(/\bmuse-ember-[\w.-]+/g)?.length !== 1 ||
        !description.includes(`backend, here ${backend} through the Responses API at reasoning effort max,`))
      throw new Error('Changed MIVAS Muse harness');
    return entries.map(r => {
      const m = r.cross_industry.metrics;
      if (!r.name || !Number.isFinite(m.pass_power_5)) throw new Error('Missing MIVAS pass^5');
      const metrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(m)) if (typeof v === 'number' && k !== 'pass_power_5') {
        const key = k === 'pass_at_1' ? 'passAt1' : k;
        if (Object.hasOwn(metrics, key)) throw new Error('Duplicate MIVAS measure: ' + key);
        metrics[key] = v;
      }
      for (const [k, v] of Object.entries(r.by_industry)) if (typeof v.metrics?.pass_power_5 === 'number') {
        metrics[k] = v.metrics.pass_power_5;
      }
      for (const [k, v] of Object.entries(r.cross_industry.by_difficulty)) if (typeof v.pass_power_5 === 'number') {
        metrics[k] = v.pass_power_5;
      }
      const models = r === muse ? [r.model, backend] : r.model.split(' + ');
      return { model: r.name, models: models.length > 1 ? models : undefined, score: m.pass_power_5!, trials: 5,
        link: harnessURL(r.slug), metrics };
    });
  },
};
export default board;
