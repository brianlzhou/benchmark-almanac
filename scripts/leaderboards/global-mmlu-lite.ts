// The post-May-2025 Kaggle board includes Burmese. Its 16-language
// Average is distinct from the original 15, the later 18 and the later 23.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { KAGGLE_TERMS, kaggleFeed } from './kaggle-game-arena.ts';

const feed = kaggleFeed('cohere-labs', 'global-mmlu-lite');
const original = ['Arabic', 'Bengali', 'Chinese', 'English', 'French', 'German', 'Hindi', 'Indonesian', 'Italian', 'Japanese', 'Korean', 'Portuguese', 'Spanish', 'Swahili', 'Yoruba'];
const languages = [...original, 'Burmese'];
const splits = ['Culturally Agnostic', 'Culturally Sensitive'];
const tasks = [...languages, ...splits];
const parts: NonNullable<Leaderboard['parts']> = {};
const stats: NonNullable<Leaderboard['stats']> = {
  mean15: { name: 'Mean across the original 15 languages', unit: '%', better: 'higher', note: 'The Almanac averages the 15 current language scores without Burmese. This does not recreate the original paper runs.' },
};
for (const name of tasks) {
  parts[name] = { name, group: splits.includes(name) ? 'Cultural sensitivity' : 'Language' };
  for (const suffix of ['Low', 'High']) {
    stats[name + suffix] = { name: name + (suffix === 'Low' ? ' lower' : ' upper') + ' confidence bound', unit: '%' };
  }
}

interface Result {
  hasNumericResult: boolean;
  numericResult: { value: number; hasConfidenceInterval: boolean; confidenceInterval: number; hasUnevenConfidenceInterval: boolean };
  evaluationDate?: string;
}
interface Entry {
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName?: string;
  candidateClass: string;
  harnessName?: string;
  agentName?: string;
  taskResults: { benchmarkTaskName: string; result: Result }[];
}
export function globalLiteRows(entries: Entry[]): LeaderboardRow[] {
  if (!entries.length) throw new Error('Missing Global MMLU Lite runs');
  const seen = new Set<string>();
  return entries.map(r => {
    const byTask = new Map(r.taskResults.map(t => [t.benchmarkTaskName, t.result]));
    if (r.taskResults.length !== tasks.length + 1 || byTask.size !== r.taskResults.length ||
        r.candidateClass !== 'modelVersion' || r.harnessName || r.agentName) {
      throw new Error('Global MMLU Lite task or candidate set changed');
    }
    const metrics: Record<string, number> = {};
    const percentage = (name: string) => {
      const result = byTask.get(name);
      const n = result?.numericResult;
      if (!result?.hasNumericResult || !n || !Number.isFinite(n.value) || n.value < 0 || n.value > 1 ||
          n.hasUnevenConfidenceInterval) throw new Error('Invalid Global MMLU Lite result for ' + name);
      if (n.hasConfidenceInterval) {
        const width = n.confidenceInterval;
        if (!Number.isFinite(width) || width < 0 || width > 1) throw new Error('Invalid Global MMLU Lite interval');
        const key = name === 'Average' ? 'ci' : name;
        metrics[key + 'Low'] = (n.value - width) * 100;
        metrics[key + 'High'] = (n.value + width) * 100;
      }
      return n.value * 100;
    };
    for (const name of tasks) metrics[name] = percentage(name);
    const score = percentage('Average');
    const mean = (names: string[]) => names.reduce((sum, key) => sum + metrics[key], 0) / names.length;
    if (Math.abs(mean(languages) - score) > 1e-8) throw new Error('Expected the 16-language Kaggle average');
    metrics.mean15 = mean(original);
    const model = r.modelVersionSlug === 'gemini-2.5-flash-preview-05-20'
      ? r.modelVersionSlug : r.modelVersionName.trim() || r.modelVersionSlug;
    const setting = r.modelVersionConfigName || undefined;
    const date = byTask.get('Average')?.evaluationDate?.slice(0, 10);
    const key = JSON.stringify([model, setting, date]);
    if (!model || seen.has(key)) throw new Error('Missing or duplicate Global MMLU Lite entry');
    seen.add(key);
    return { model, setting, score, date, metrics, low: metrics.ciLow, high: metrics.ciHigh };
  });
}
const board: Leaderboard = {
  benchmark: 'global-mmlu-lite', host: 'Kaggle',
  url: 'https://www.kaggle.com/benchmarks/cohere-labs/global-mmlu-lite',
  feed, terms: KAGGLE_TERMS,
  headline: 'Kaggle averages 16 languages, including Burmese. The Almanac also computes a mean across the original 15 languages from those same runs.',
  parts, stats,
  aliases: { 'Command A': 'cohere-command-a', 'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025' },
  async fetch() { return globalLiteRows((await fetchJson<{ rows: Entry[] }>(feed)).rows); },
};
export default board;
