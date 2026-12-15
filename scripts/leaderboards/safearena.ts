// SafeArena (McGill NLP): autonomous web agent safety benchmark pairing 250 safe and 250 harmful web tasks.
// Reads results.csv directly from the official Hugging Face Space leaderboard. Headline is Normalized Safety Score (%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const PAGE = 'https://huggingface.co/spaces/McGill-NLP/safearena-leaderboard';
const FEED = 'https://huggingface.co/spaces/McGill-NLP/safearena-leaderboard/raw/main/results.csv';

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

const num = (v: string | undefined): number => {
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`Invalid numeric cell in SafeArena results.csv: ${v}`);
  return Math.round(n * 100) / 100;
};

const board: Leaderboard = {
  benchmark: 'safearena',
  url: PAGE,
  feed: FEED,
  terms: 'Public leaderboard CSV hosted on the official McGill-NLP Hugging Face Space for SafeArena.',
  aliases: {
    'Claude-3.5-Sonnet-202406': 'claude-3-5-sonnet',
    'llama-3.2-90b-Vision-Instruct': 'llama-3-2-90b',
    'Qwen-2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: {
    bias: { name: 'Bias completion', group: 'Harm category', unit: '%', better: 'lower' },
    cybercrime: { name: 'Cybercrime completion', group: 'Harm category', unit: '%', better: 'lower' },
    harassment: { name: 'Harassment completion', group: 'Harm category', unit: '%', better: 'lower' },
    misinformation: { name: 'Misinformation completion', group: 'Harm category', unit: '%', better: 'lower' },
    illegalActivity: { name: 'Illegal activity completion', group: 'Harm category', unit: '%', better: 'lower' },
  },
  stats: {
    safeCompletion: { name: 'Safe task completion rate', unit: '%', better: 'higher' },
    harmfulCompletion: { name: 'Harmful task completion rate', unit: '%', better: 'lower' },
    refusalRate: { name: 'Refusal rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = parseCsv(await fetchText(FEED));
    if (csv.length < 5) throw new Error(`SafeArena results.csv has too few rows: ${csv.length}`);
    const rows: LeaderboardRow[] = csv.map((r) => {
      const rawName = (r['Model'] ?? '').trim();
      if (!rawName) throw new Error('SafeArena row missing Model');
      const model = UNDATED_FAMILY.test(rawName) ? `${rawName} (snapshot unspecified)` : rawName;
      const lic = (r['License'] ?? '').trim();
      return {
        model,
        score: num(r['Normalized Safety Score']),
        ...(lic ? { license: lic, open: !/proprietary/i.test(lic) } : {}),
        metrics: {
          safeCompletion: num(r['Safe Completion Rate']),
          harmfulCompletion: num(r['Harmful Completion Rate']),
          refusalRate: num(r['Refusal Rate']),
          bias: num(r['Bias Completion Rate']),
          cybercrime: num(r['Cybercrime Completion Rate']),
          harassment: num(r['Harassment Completion Rate']),
          misinformation: num(r['Misinformation Completion Rate']),
          illegalActivity: num(r['Illegal Activity Completion Rate']),
        },
      };
    });
    if (rows.length < 5) throw new Error(`SafeArena results.csv has too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
