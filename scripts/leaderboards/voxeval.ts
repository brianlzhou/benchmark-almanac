// The source reports no overall score. The headline is the plain mean of the 11 input audio condition parts, computed by this importer.
// VoxEval tests spoken knowledge question answering across six speakers, three speaking styles, and two audio quality conditions.
// Table 5 reports accuracy (%) across all 11 conditions for five end-to-end spoken language models and a cascaded Whisper + Llama-3.1-8B baseline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.818.pdf';

const CONDITIONS = [
  { key: 'alloy', label: 'Alloy', group: 'Speakers' },
  { key: 'echo', label: 'Echo', group: 'Speakers' },
  { key: 'fable', label: 'Fable', group: 'Speakers' },
  { key: 'nova', label: 'Nova', group: 'Speakers' },
  { key: 'onyx', label: 'Onyx', group: 'Speakers' },
  { key: 'shimmer', label: 'Shimmer', group: 'Speakers' },
  { key: 'linguistic', label: 'Linguistic', group: 'Speaking Styles' },
  { key: 'speed', label: 'Speed', group: 'Speaking Styles' },
  { key: 'pitch', label: 'Pitch', group: 'Speaking Styles' },
  { key: 'noise', label: 'Noise', group: 'Audio Qualities' },
  { key: 'other_env', label: 'Other Env Acou', group: 'Audio Qualities' },
] as const;

const MODELS: { model: string; models?: string[] }[] = [
  { model: 'SpeechGPT' },
  { model: 'TWIST' },
  { model: 'SPIRIT-LM' },
  { model: 'Moshi' },
  { model: 'GLM-4-Voice' },
  { model: 'Whisper + Llama-3.1-8B', models: ['Whisper', 'Llama-3.1-8B'] },
];

const board: Leaderboard = {
  benchmark: 'voxeval',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.818/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.818/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its 11 input audio condition accuracies in Table 5.',
  aliases: {
    'GLM-4-Voice': 'glm-4-voice-9b',
    Moshi: 'moshi',
  },
  parts: Object.fromEntries(
    CONDITIONS.map((c) => [c.key, { name: c.label === 'Other Env Acou' ? 'Other Environment Acoustics' : c.label, group: c.group, unit: '%', better: 'higher' }]),
  ),
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 5: Evaluation accuracy (%) of popular SLMs')[0]?.split('\f').at(-1);
    if (!section || !section.includes('SpeechGPT') || !section.includes('GLM-4-Voice')) {
      throw new Error('Missing Table 5 in VoxEval paper');
    }

    const rows: LeaderboardRow[] = MODELS.map((m) => ({
      model: m.model,
      ...(m.models ? { models: m.models } : {}),
      score: NaN,
      metrics: {},
    }));

    const lines = section.split('\n');
    for (const cond of CONDITIONS) {
      const re = new RegExp(`^\\s*${cond.label}\\s+((?:\\d+\\.\\d+\\s+){5}\\d+\\.\\d+)\\s*$`);
      const line = lines.find((l) => re.test(l));
      if (!line) throw new Error(`Missing row for ${cond.label} in VoxEval Table 5`);
      const vals = line.match(re)![1].trim().split(/\s+/).map(Number);
      vals.forEach((v, i) => { rows[i].metrics![cond.key] = v; });
    }

    for (const r of rows) {
      const vals = CONDITIONS.map((c) => r.metrics![c.key]);
      r.score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
    }

    return checked(rows, 6);
  },
};

export default board;
