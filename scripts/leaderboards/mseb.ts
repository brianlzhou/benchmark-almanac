// MSEB published normalized 0–100 averages from the public Gradio dataframes. The six task families have distinct metrics. The Overall tab reports WER for transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = "https://google-mseb-leaderboard.hf.space/config";
// Undated API families do not identify a snapshot. Keep these as unlisted entries.
const identity = (name: string) => /^(?:GPT[ -]?4o(?:[ -]?mini)?|GPT[ -]?4(?:[ -]?Turbo)?|GPT-3[.-]5(?:-Turbo)?|ChatGPT|Gemini[ -]1[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]5[ -](?:Pro|Flash)|Gemini[ -]2[.-]0[ -]Flash|Claude[ -]?3[.-]5[ -]Sonnet|DeepSeek[ -](?:R1|V3))$/i.test(name) ? `${name} (snapshot unspecified)` : name;
const board: Leaderboard = {
  benchmark: "mseb",
  parts: {
    Transcription: { name: 'Transcription word error rate', group: 'Task type', unit: '%', better: 'lower' },
    Reasoning: { name: 'Reasoning', group: 'Task type' },
    Classification: { name: 'Classification', group: 'Task type' },
    Reranking: { name: 'Reranking', group: 'Task type' },
    Retrieval: { name: 'Retrieval', group: 'Task type' },
    Clustering: { name: 'Clustering', group: 'Task type' },
  },
  url: "https://huggingface.co/spaces/google/mseb-leaderboard",
  feed: FEED,
  terms: "Public results published by the benchmark authors at google-mseb-leaderboard.hf.space; retain source attribution and follow the upstream terms.",
  headline: 'The Overall tab reports a macro-average of normalized task scores. Missing task families remain blank. Lower transcription error rates are better.',
  async fetch() { return msebRows(await fetchJson<Config>(FEED)); },
};

type Config = { components: { type: string; props: { label?: string; value?: unknown } }[] };
const headings = ['Classification', 'Clustering', 'Reasoning', 'Reranking', 'Retrieval', 'Transcription'];

export function msebRows(config: Config): LeaderboardRow[] {
  let tab = '';
  const data: { headers: string[]; data: unknown[][] }[] = [];
  for (const component of config.components) {
    if (component.type === 'tabitem') tab = component.props.label ?? '';
    if (component.type === 'dataframe' && tab === 'Overall')
      data.push(component.props.value as typeof data[number]);
  }
  const expected = ['Rank', 'Model', 'Tags', 'Average ↑', ...headings.map(s => s + (s === 'Transcription' ? ' ↓' : ' ↑'))];
  if (data.length !== 1 || data[0].headers.join('|') !== expected.join('|') || data[0].data.length < 35)
    throw new Error('Missing MSEB Overall table or unexpected score direction');
  const seen = new Set<string>();
  return data[0].data.map(row => {
    const [, label, setting, score, ...values] = row;
    const name = typeof label === 'string' && label.match(/^\[([^\]]+)\]\(https:\/\/.+\)$/)?.[1];
    const key = JSON.stringify([name, setting]);
    if (!name || !setting || typeof setting !== 'string' || seen.has(key) || values.length !== headings.length ||
        typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100)
      throw new Error('Invalid MSEB run');
    seen.add(key);
    const metrics: Record<string, number> = {};
    values.forEach((v, i) => {
      // Google sorts missing values last. Its formatting.py uses the opposite
      // sentinel for Transcription, the only column where lower is better.
      const missing = headings[i] === 'Transcription' ? 1e9 : -1e9;
      if (v === null || v === missing) return;
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v >= 1e9 || (headings[i] !== 'Transcription' && v > 100))
        throw new Error('Invalid MSEB category average');
      metrics[headings[i]] = v;
    });
    if (!Object.keys(metrics).length) throw new Error('Missing MSEB component scores');
    return { model: identity(name), score, setting, metrics };
  });
}
export default board;
