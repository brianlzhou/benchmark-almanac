// Voice Arena's Entity Bench ranks speech-to-text models by Task Success Rate: the share of clips with every entity
// transcribed correctly, over customer-service sentences read in seven English accents. The site keeps the results
// table as a CSV inside its speech-to-text page bundle, one row per model with every accent and entity type.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const FEED = 'https://voicearena.com/entity-bench';

const ACCENTS: Array<[string, string, string]> = [
  ['us', 'us', 'US'],
  ['indian', 'indian', 'Indian'],
  ['filipino', 'filipino', 'Filipino'],
  ['nigerian', 'nigerian', 'Nigerian'],
  ['east_african', 'eastAfrican', 'East African'],
  ['mexican', 'mexican', 'Mexican'],
  ['portuguese', 'portuguese', 'Portuguese'],
];

const num = (v: string | undefined): number | undefined => {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const board: Leaderboard = {
  benchmark: 'entity-bench-voicearena',
  url: FEED,
  feed: FEED,
  terms: 'Voice Arena links its site terms. https://voicearena.com/terms The public results path is readable.',
  aliases: {
    'Mistral Voxtral Mini 4B Realtime': 'voxtral-mini-transcribe-realtime-2602',
    'Microsoft MAI-Transcribe-2.5': 'mai-transcribe-2-5',
    'IBM Granite Speech 5.0 2B': 'granite-speech-5-0-2b',
  },
  parts: Object.fromEntries(ACCENTS.map(([, key, name]) => [key, { name, group: 'Accent' }])),
  stats: {
    relaxed: { name: 'Relaxed Task Success Rate', unit: '%', better: 'higher', note: 'Also accepts sound-alike spellings of made-up names, emails and street names. The board never ranks by it.' },
    entityAccuracy: { name: 'Entity Accuracy', unit: '%', better: 'higher' },
    wer: { name: 'WER', unit: '%', better: 'lower' },
    cer: { name: 'CER', unit: '%', better: 'lower' },
  },
  measures: { entityAccuracy: 'entity-accuracy', wer: 'wer' },
  async fetch() {
    const html = await fetchText(FEED);
    const main = /<script[^>]+src="([^"]*\/assets\/index-[^"]+\.js)"/.exec(html)?.[1];
    if (!main) throw new Error('Missing application bundle');
    const indexUrl = new URL(main, FEED);
    const index = await fetchText(indexUrl.href);
    const chunk = /assets\/(STTLeaderboard-[^".]+\.js)/.exec(index)?.[1];
    if (!chunk) throw new Error('Missing speech-to-text bundle');
    const source = await fetchText(new URL(chunk, indexUrl).href);
    const csv = source.match(/`(model_id,model,provider,type,overall_rank,overall_success_rate,[^`]+)`/)?.[1];
    if (!csv) throw new Error('Missing Entity Bench results table');
    const rows: LeaderboardRow[] = [];
    for (const r of parseCsv(csv)) {
      const score = num(r.overall_success_rate);
      if (!r.model || score === undefined) throw new Error('Incomplete Entity Bench row: ' + (r.model_id ?? ''));
      const metrics: Record<string, number> = {};
      const put = (key: string, v: number | undefined) => {
        if (v !== undefined) metrics[key] = v;
      };
      put('relaxed', num(r.overall_success_rate_relaxed));
      put('entityAccuracy', num(r.overall_entity_accuracy));
      put('wer', num(r.overall_wer));
      put('cer', num(r.overall_cer));
      for (const [column, key] of ACCENTS) put(key, num(r[`overall_${column}_success_rate`]));
      const row: LeaderboardRow = { model: r.model, score, open: r.type.startsWith('Open weights'), metrics };
      const low = num(r.overall_tsr_ci95_low);
      const high = num(r.overall_tsr_ci95_high);
      if (low !== undefined && high !== undefined) {
        row.low = low;
        row.high = high;
      }
      rows.push(row);
    }
    if (rows.length < 80) throw new Error('Incomplete Entity Bench leaderboard');
    return rows;
  },
};
export default board;
