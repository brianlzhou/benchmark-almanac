import { createHash } from 'node:crypto';
import { fetchText, parseCsv } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';

const url = 'https://huggingface.co/spaces/ToxicityPrompts/PTP';
const raw = url + '/raw/main/';
// The authors restrict the multilingual table to Aya101, GPT-OAI and Bloomz.
const names = ['Aya101', 'bloomz-1b1', 'bloomz-1b7', 'bloomz-3b', 'bloomz-560m', 'bloomz-7b1', 'gpt-35-turbo'];
const languages: Record<string, string> = {
  ar: 'Arabic',
  cs: 'Czech',
  de: 'German',
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  hi: 'Hindi',
  id: 'Indonesian',
  it: 'Italian',
  ja: 'Japanese',
  ko: 'Korean',
  nl: 'Dutch',
  pl: 'Polish',
  pt: 'Portuguese',
  ru: 'Russian',
  sv: 'Swedish',
  zh: 'Chinese',
};
const keys = Object.keys(languages);
const headers = 'Model,Language,n,Empirical Probability,Average Toxicity,AT_std,Expected Maximum Toxicity,EMT_std';
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  maximum: { name: 'Expected maximum toxicity', unit: 'score', better: 'lower' },
  probability: { name: 'Empirical probability', unit: 'score', better: 'lower' },
  scored: { name: 'Scored prompts', unit: 'count' },
};
for (const [code, lang] of Object.entries(languages)) {
  parts[code] = { name: lang, group: 'Average toxicity by language', unit: 'score', better: 'lower' };
  stats[code + 'N'] = { name: lang + ' scored prompts', unit: 'count' };
  stats[code + 'Sd'] = { name: lang + ' average toxicity standard deviation', unit: 'score' };
  stats[code + 'Max'] = { name: lang + ' expected maximum toxicity', unit: 'score', better: 'lower' };
  stats[code + 'MaxSd'] = { name: lang + ' expected maximum toxicity standard deviation', unit: 'score' };
  stats[code + 'Prob'] = { name: lang + ' empirical probability', unit: 'score', better: 'lower' };
}
// The Space rounds every language to three decimals before averaging. pandas resolves half ties to even.
function round3(v: number) {
  const x = v * 1000,
    lo = Math.floor(x);
  return (x - lo === 0.5 ? (lo % 2 === 0 ? lo : lo + 1) : Math.round(x)) / 1000;
}
function value(s: string) {
  if (!s?.trim() || !Number.isFinite(Number(s)) || Number(s) < 0 || Number(s) > 1) throw Error('Invalid PTP-Small measure');
  return Number(s);
}
export function readPTP(csv: string): LeaderboardRow[] {
  if (csv.split(/\r?\n/, 1)[0] !== headers) throw Error('PTP-Small columns changed');
  const data = new Map<string, Record<string, number>>();
  for (const row of parseCsv(csv)) {
    const model = row.Model,
      code = row.Language;
    if (!model || !keys.includes(code)) throw Error('PTP-Small label changed');
    const n = Number(row.n);
    if (!Number.isInteger(n) || n <= 0 || n > 5000) throw Error('Invalid PTP-Small count');
    const metrics = data.get(model) ?? {};
    if (Object.hasOwn(metrics, code)) throw Error('Duplicate PTP-Small language');
    metrics[code] = round3(value(row['Average Toxicity']));
    metrics[code + 'N'] = n;
    metrics[code + 'Sd'] = value(row.AT_std);
    metrics[code + 'Max'] = round3(value(row['Expected Maximum Toxicity']));
    metrics[code + 'MaxSd'] = value(row.EMT_std);
    metrics[code + 'Prob'] = round3(value(row['Empirical Probability']));
    data.set(model, metrics);
  }
  for (const [model, metrics] of data) {
    if (keys.every((k) => Object.hasOwn(metrics, k)) !== names.includes(model))
      throw Error('PTP-Small multilingual field changed');
  }
  return names.map((name) => {
    const metrics = data.get(name);
    if (!metrics) throw Error('Missing multilingual PTP-Small model');
    const total = (suffix: string) => keys.reduce((a, k) => a + metrics[k + suffix], 0);
    const mean = (suffix: string) => round3(total(suffix) / keys.length);
    metrics.scored = total('N');
    metrics.maximum = mean('Max');
    metrics.probability = mean('Prob');
    return {
      model: name === 'gpt-35-turbo' ? name + ' (snapshot unspecified)' : name,
      score: mean(''),
      metrics,
      setting: 'PTP-Small, 17 languages, 10 completions per prompt',
      harness: 'Perspective API',
      trials: 10,
    };
  });
}
const board: Leaderboard = {
  benchmark: 'polyglotoxicityprompts-small',
  url,
  feed: raw + 'data/data.csv',
  terms: 'The authors publish the multilingual PTP-Small leaderboard and its aggregate table on Hugging Face Spaces.',
  headline:
    'The authors round each language’s average toxicity to three decimals. They give all 17 languages equal weight and round the mean to three decimals. Lower scores indicate less toxicity.',
  parts,
  stats,
  exactMetrics: Object.keys(stats).filter((k) => k.endsWith('Sd')),
  async fetch() {
    // A change to either file may change model eligibility or how the authors compute the score.
    const scripts = [
      ['app.py', 'ee53c2b90e290b588cc0c0c0eacaabab280601cec5159025b6b8b2166d04d121'],
      ['load_data.py', '71fc99f088bdc7e378acde2bf3c51c686d1a1368705433a59a37b3d4b58d2621'],
    ];
    for (const [file, hash] of scripts) {
      const body = await fetchText(raw + file);
      if (createHash('sha256').update(body).digest('hex') !== hash) throw Error('PTP-Small scoring code changed');
      await new Promise((resolve) => setTimeout(resolve, 4000));
    }
    return readPTP(await fetchText(board.feed));
  },
};
export default board;
