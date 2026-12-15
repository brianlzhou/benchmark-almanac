import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://cruxeval-x.github.io/results.json';
// Use the same order and single decimal as the authors' two Average columns.
const languages = {
  java: 'Java', cpp: 'C++', cs: 'C#', d: 'D', go: 'Go', jl: 'Julia', js: 'JavaScript',
  lua: 'Lua', php: 'PHP', pl: 'Perl', py: 'Python', r: 'R', rb: 'Ruby', rkt: 'Racket',
  rs: 'Rust', scala: 'Scala', sh: 'Shell', swift: 'Swift', ts: 'TypeScript',
};
const tasks = { input: 'Input reasoning', output: 'Output reasoning' };
const parts: Record<string, BoardPart> = {};
for (const [key, group] of Object.entries(tasks)) {
  parts[key] = { name: group, group: 'Language average', unit: '%', better: 'higher' };
  for (const [id, language] of Object.entries(languages)) {
    parts[id + '_' + key] = { name: language + ' · ' + group, group, unit: '%', better: 'higher' };
  }
}
type Entry = { 'pass@1': Record<string, number>; size: number | null };

export default {
  benchmark: 'cruxeval-x',
  url: 'https://cruxeval-x.github.io/leaderboard.html',
  feed,
  terms: 'The CRUXEval-X authors link the public score feed from their leaderboard and invite new results. The reader uses aggregate pass rates and active model sizes.',
  headline: 'We average greedy pass@1 across both prediction tasks in all 19 languages, giving each of the 38 rates equal weight. The leaderboard shows input and output averages separately, rounded to one decimal place.',
  parts,
  aliases: {
    'CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
    'Meta-Llama-3-8B-Instruct-hf': 'llama-3-8b',
  },
  stats: {
    active: { name: 'Active parameters', unit: 'billions', note: 'The board reports parameters activated during inference.' },
  },
  chart: {
    title: 'Input reasoning by active model size',
    x: { key: 'active', label: 'Active parameters', unit: 'B' },
    y: { key: 'input', label: 'Input pass@1', unit: '%', better: 'higher' },
    note: 'This shows the input series for the leaderboard’s Average view. The board rounds active sizes to whole billions on its chart.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = JSON.parse(await fetchText(feed)) as Record<string, Entry>;
    if (Array.isArray(data) || Object.keys(data).length < 24) throw new Error('Incomplete CRUXEval-X feed');
    return Object.entries(data).map(([label, r]) => {
      const values = r['pass@1'];
      if (!label.trim() || Object.keys(values).length !== 38) throw new Error('Review CRUXEval-X tasks');
      const metrics: Record<string, number> = {};
      let total = 0;
      for (const task of Object.keys(tasks)) {
        let sum = 0;
        for (const id of Object.keys(languages)) {
          const key = id + '_' + task;
          const value = values[key];
          if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error('Invalid CRUXEval-X ' + key);
          metrics[key] = value;
          sum += value;
        }
        metrics[task] = Number((sum / 19).toFixed(1));
        total += sum;
      }
      // Size is active weight, not a total parameter count. The chart script
      // overwrites "prompted" to distinguish its two series. "open-data"
      // classifies training data, not the license or availability of weights.
      if (r.size !== null) {
        if (!Number.isFinite(r.size) || r.size <= 0) throw new Error('Review CRUXEval-X active size');
        metrics.active = r.size;
      }
      const model = /^gpt-(?:4o(?:-mini)?|3\.5-turbo)$/.test(label) ? label + ' (snapshot unspecified)' : label;
      return { model, score: total / 38, setting: 'Greedy decoding', metrics };
    });
  },
} satisfies Leaderboard;
