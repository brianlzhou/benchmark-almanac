import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

// Table 4 of the LiveAV-Bench paper, which Google DeepMind published beside Gemini Live Duplex 1.
// pdftotext wraps the first model name across two lines, so each row is matched by its own name instead of by column.
const PDF = 'https://storage.googleapis.com/gweb-uniblog-publish-prod/documents/liveav-bench__evaluating_real-time_audio-visual_full-duplex_assistants.pdf';
const CAPTION = 'Table 4 | Main results on LiveAV-Bench (861 scored tapes, 1,944 moments';
/** The four live assistants of the paper, with the shape pdftotext gives each name. */
// "(PV)" is the paper's label for running Gemini Live 1 with proactive video, a mode over the whole set, not a
// separate model, so it becomes the row's setting.
const MODELS: { model: string; match: RegExp; setting: string; date: string }[] = [
  { model: 'Gemini Live Duplex 1', match: /Gemini Live Du-/, setting: 'thinking_level=medium', date: '2026-12-11' },
  { model: 'Gemini Live 1', match: /Gemini Live 1 \(PV\)/, setting: 'proactive video, thinking_level=medium', date: '2026-12-13' },
  { model: 'Qwen3.8-Omni', match: /Qwen3\.8-Omni/, setting: 'Singapore, representation_compact=normal', date: '2026-12-09' },
  { model: 'GPT-Realtime-2.1', match: /GPT-Realtime-2\.1/, setting: 'image_detail=low, truncation_retention_ratio=0.8', date: '2026-12-09' },
];
/** Natural, Smart, Fast and the index, each printed as "75.2 [72.8, 77.5]", then "median / p90" seconds. */
const CELL = String.raw`(\d+\.\d) \[(\d+\.\d), (\d+\.\d)\]`;
const VALUES = new RegExp(`${CELL}\\s+${CELL}\\s+${CELL}\\s+${CELL}\\s+` + String.raw`(\d+\.\d) \/ (\d+\.\d)`);
function requireField(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('liveav-bench: ' + why);
}
function pillar(value: string, lo: string, hi: string, key: string) {
  const score = Number(value);
  const low = Number(lo);
  const high = Number(hi);
  requireField(low >= 0 && low <= score && score <= high && high <= 100, 'invalid ' + key);
  return { score, low, high };
}

export function parseTable(text: string): LeaderboardRow[] {
  const start = text.indexOf(CAPTION);
  requireField(start >= 0, 'results table caption changed');
  const end = text.indexOf('Figure 3 | Main results on LiveAV-Bench', start);
  requireField(end > start, 'results table end marker changed');
  const section = text.slice(start, end);
  requireField(
    /thinking_level=medium \(Table D1\); TTFA reports median \/ p90 time to first audio in seconds\./.test(section),
    'run settings changed',
  );
  requireField(
    /Model\s+Natural ↑\s+Smart ↑\s+Fast ↑\s+Index ↑\s+TTFA \(s\)/.test(section),
    'table headings changed',
  );
  const lines = section.split(/\r?\n/);
  const rows = MODELS.map(({ model, match, setting, date }) => {
    const line = lines.find(l => match.test(l));
    requireField(line, 'missing row for ' + model);
    const m = line.match(VALUES);
    requireField(m, 'unreadable row for ' + model);
    const natural = pillar(m[1], m[2], m[3], 'Natural');
    const smart = pillar(m[4], m[5], m[6], 'Smart');
    const fast = pillar(m[7], m[8], m[9], 'Fast');
    const index = pillar(m[10], m[11], m[12], 'the LiveAV index');
    // The paper's index is a published weighted geometric mean, so it is checked, never recomputed into a score.
    const weighted = natural.score ** 0.4 * smart.score ** 0.4 * fast.score ** 0.2;
    requireField(Math.abs(weighted - index.score) <= 0.2, 'the index no longer matches its published weights');
    const ttfa = Number(m[13]);
    const ttfaP90 = Number(m[14]);
    requireField(ttfa > 0 && ttfaP90 >= ttfa, 'invalid time to first audio');
    return {
      model,
      score: index.score,
      low: index.low,
      high: index.high,
      setting,
      date,
      metrics: {
        natural: natural.score, naturalLow: natural.low, naturalHigh: natural.high,
        smart: smart.score, smartLow: smart.low, smartHigh: smart.high,
        fast: fast.score, fastLow: fast.low, fastHigh: fast.high,
        ttfa,
        ttfaP90,
      },
      preserveScorePrecision: true,
    } satisfies LeaderboardRow;
  });
  requireField(lines.filter(line => VALUES.test(line)).length === MODELS.length, 'unexpected result count');
  // D1 distinguishes the real-time Qwen endpoint and GPT's selected run from two alternative settings.
  const appendix = text.slice(end).split('Table D1 | Model and API configuration.')[1]?.split('Table E1 |')[0] ?? '';
  const settings = appendix.replace(/\s+/g, ' ');
  const config = settings.split(/(?=Gemini Live Gemini Live Duplex 1|Gemini Live 1 Gemini Live 1|Qwen3\.8-Omni qwen3\.8-omni-|GPT-Realtime-2\.1 gpt-realtime-2\.1)/);
  const checks = [
    /Duplex 1 .*thinking_level=medium/,
    /\(PV\).*thinking_level=medium.*proactive video/,
    /qwen3\.8-omni- .*representation_ .*flash-realtime .*compact=normal .*Singapore endpoint/,
    /gpt-realtime-2\.1 .*truncation_ .*retention_ratio=0\.8.*image_detail=low/,
  ];
  requireField(config.length === 5 && config[0].includes('image_detail=low, index ' + rows[3].score + ')'), 'Table D1 configuration changed');
  for (const [i, row] of rows.entries()) {
    const detail = config[i + 1];
    requireField(checks[i].test(detail) && detail.includes(row.date) && detail.includes('861/861'), 'Table D1 changed for ' + row.model);
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'liveav-bench',
  static: 'paper',
  url: PDF,
  feed: PDF,
  terms: 'Google DeepMind published the LiveAV-Bench paper on its own blog storage. The almanac credits Tables 4, D1 and E1.',
  headline:
    'Table 4 reports a weighted geometric mean across 861 recordings and 1,944 moments. The 95% bootstrap intervals use 542 source videos.',
  // Table D1 names qwen3.8-omni-flash-realtime. Other papers use the short name for different endpoints.
  aliases: { 'Qwen3.8-Omni': 'qwen3-8-omni-flash-realtime' },
  stats: {
    naturalLow: { name: 'Natural 95% lower bound', unit: 'score' },
    naturalHigh: { name: 'Natural 95% upper bound', unit: 'score' },
    natural: { name: 'Natural', unit: 'score', better: 'higher', note: 'Conversational flow over a live video stream. 40% of the index.' },
    smartLow: { name: 'Smart 95% lower bound', unit: 'score' },
    smartHigh: { name: 'Smart 95% upper bound', unit: 'score' },
    smart: { name: 'Smart', unit: 'score', better: 'higher', note: 'Visual content and on-time proactivity. 40% of the index.' },
    fastLow: { name: 'Fast 95% lower bound', unit: 'score' },
    fastHigh: { name: 'Fast 95% upper bound', unit: 'score' },
    fast: { name: 'Fast', unit: 'score', better: 'higher', note: 'Responsiveness. 20% of the index.' },
    ttfa: { name: 'Median time to first audio', unit: 'seconds', better: 'lower' },
    ttfaP90: { name: '90th percentile time to first audio', unit: 'seconds', better: 'lower' },
  },
  measures: { natural: 'natural', smart: 'smart', fast: 'fast' },
  async fetch() {
    return parseTable(await pdfText(PDF));
  },
};
export default board;
