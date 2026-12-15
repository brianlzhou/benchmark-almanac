// Interfaze's benchmarks/mmmlu/bench.py identifies the archived 14-language
// leaderboard as OpenCompass Lite. Keep its published overall macro accuracy.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const url = 'https://interfaze.ai/leaderboards/mmmlu';
const repo = 'https://raw.githubusercontent.com/InterfazeAI/';
const languages = {
  'FR-FR': 'French', 'PT-BR': 'Portuguese', 'BN-BD': 'Bengali', 'JA-JP': 'Japanese',
  'DE-DE': 'German', 'YO-NG': 'Yoruba', 'ES-LA': 'Spanish', 'ID-ID': 'Indonesian',
  'ZH-CN': 'Chinese', 'SW-KE': 'Swahili', 'IT-IT': 'Italian', 'AR-XY': 'Arabic',
  'KO-KR': 'Korean', 'HI-IN': 'Hindi',
};
function percent(s: string) {
  if (!/^\d+(?:\.\d+)?%$/.test(s) || parseFloat(s) > 100) throw new Error('Invalid MMMLU-Lite accuracy');
  return parseFloat(s);
}
const board: Leaderboard = {
  benchmark: 'mmmlu-lite-opencompass',
  host: 'Interfaze',
  url, feed: url,
  terms: 'Interfaze publishes this comparison and its benchmark runner. OpenCompass publishes the MMMLU-Lite test sets on Hugging Face.',
  headline: 'Interfaze reports the mean of 14 language accuracies on 19,950 MMMLU-Lite questions. Its release notes attribute the displayed Lite score to Interfaze 1 Lite.',
  parts: Object.fromEntries(Object.entries(languages).map(([code, name]) => [
    code.slice(0, 2).toLowerCase(), { name, group: 'Language', note: '1,425 questions.' },
  ])),
  async fetch() {
    const page = await fetchText(url);
    const runner = await fetchText(repo + 'interfaze-complete-benchmarks/HEAD/benchmarks/mmmlu/bench.py');
    const release = await fetchText(repo + 'interfaze-1-lite/HEAD/README.md');
    if (!runner.includes('`lite` (opencompass/mmmlu_lite,') ||
        !runner.includes('default and what the archived leaderboard numbers use') ||
        !runner.includes('PRIMARY_METRIC = "macro_accuracy"') || !runner.includes('_SPLIT = "test"') ||
        !runner.includes('dataset_id = _DATASET_LITE_ID if variant == "lite"') ||
        !runner.includes('temperature=0.0,') ||
        !runner.includes('_DATASET_LITE_ID = "opencompass/mmmlu_lite"') ||
        !runner.includes('"macro_accuracy": macro') ||
        !release.includes('MMMLU-lite, all 19,950: 1,425 questions in each of 14 languages') ||
        !release.includes("These are Interfaze 1 Lite's scores: 1.1 changes")) {
      throw new Error('Recheck the Interfaze Lite release and dataset');
    }
    const corroboration = markdownTables(release).find(t => t[0][0] === 'Benchmark' && t[0][2] === 'Interfaze 1 Lite');
    const lite = corroboration?.find(r => r[0] === 'MMMLU');
    if (lite?.[1] !== 'Knowledge in 14 languages' || !/^\d+\.\d+$/.test(lite[2])) {
      throw new Error('Missing Interfaze 1 Lite release score');
    }
    const matches = tables(page).map(t => t.map(r => r.map(c => c.text)))
      .filter(t => t[0]?.slice(0, 3).join('|') === '#|Model|Overall');
    const [header, ...data] = matches[0] ?? [];
    const codes = header?.slice(3) ?? [];
    if (matches.length !== 1 || data.length < 7 || codes.length !== 14 ||
        new Set(codes).size !== 14 || !Object.keys(languages).every(c => codes.includes(c))) {
      throw new Error('Incomplete MMMLU-Lite comparison');
    }
    const seen = new Set<string>();
    const rows = data.map(row => {
      if (row.length !== header.length || !row[1] || !/^\d+$/.test(row[0])) throw new Error('Malformed MMMLU-Lite row');
      let model = row[1];
      const score = percent(row[2]);
      if (model === 'Interfaze-1.1-Lite') {
        if (score !== Number(lite[2])) throw new Error('Check the new Interfaze Lite score');
        model = 'Interfaze-1-Lite';
      }
      const metrics = Object.fromEntries(codes.map((c, j) => [c.slice(0, 2).toLowerCase(), percent(row[j + 3])]));
      // Each reported percentage has independent one-decimal rounding.
      const mean = Object.values(metrics).reduce((a, b) => a + b) / 14;
      if (seen.has(model) || Math.abs(mean - score) > 0.100001) throw new Error('Check MMMLU-Lite results for ' + model);
      seen.add(model);
      return { model, score, metrics, setting: 'Interfaze, 14 languages, temperature 0' };
    });
    if (!seen.has('Interfaze-1-Lite')) throw new Error('Missing Interfaze Lite run');
    return rows;
  },
};
export default board;
