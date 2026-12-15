// The authors' site lists a subset of the models, with scores across all
// 1,320 questions. Its linked Space stores submissions in a private dataset.
import type { BoardPart, Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://mmmu-japanese-benchmark.github.io/JMMMU/';
const feed = url + 'score.json';
const groups: Record<string, Record<string, [string, number]>> = {
  cultureSpecific: {
    japaneseArt: ['Japanese art', 150], japaneseHeritage: ['Japanese heritage', 150],
    japaneseHistory: ['Japanese history', 150], worldHistory: ['World history', 150],
  },
  cultureAgnostic: {
    artPsychology: ['Art and psychology', 90], business: ['Business', 150], science: ['Science', 120],
    healthMedicine: ['Medicine', 150], techEngineering: ['Technology and engineering', 210],
  },
};
const parts: Record<string, BoardPart> = {
  cultureSpecific: { name: 'Culture-specific', group: 'Subject type' },
  cultureAgnostic: { name: 'Culture-agnostic', group: 'Subject type' },
};
for (const [group, subjects] of Object.entries(groups)) {
  for (const [id, [name]] of Object.entries(subjects)) parts[id] = { name, group: parts[group].name };
}
const board: Leaderboard = {
  benchmark: 'jmmmu', url, feed, parts,
  terms: 'The authors publish the JMMMU project leaderboard as public JSON without a separate score license.',
  headline: 'Overall accuracy on all 1,320 Japanese questions for the models listed on the project page. The English comparison uses only the 720 culture-agnostic questions.',
  aliases: { 'GPT-4o (2024-05-13)': 'gpt-4o-may-2024', 'Claude 3.5 Sonnet (2024-06-20)': 'claude-3-5-sonnet' },
  stats: { original: { name: 'Culture-agnostic accuracy in English', unit: '%', better: 'higher' } },
  async fetch() {
    const data = await fetchJson<Record<string, unknown>[]>(feed);
    const rows = data.filter(r => r.model !== 'Random Choice').map(r => {
      if (typeof r.model !== 'string') throw new Error('JMMMU: missing name');
      const textOnly = r.model.endsWith(', text only)');
      if (r.modelType !== (textOnly ? 'LLM' : 'LMM')) throw new Error('JMMMU: changed model types');
      const model = guardW4Snapshot(r.model.replace(/, text only\)$/, ')'));
      const size = r.modelSize == null ? null : String(r.modelSize).match(/^(\d+(?:\.\d+)?)B$/);
      if (r.modelSize != null && !size) throw new Error('JMMMU: unknown model size');
      const read = (key: string) => {
        const n = r[key];
        if (typeof n !== 'number' || !(n >= 0 && n <= 100)) throw new Error('JMMMU: invalid ' + key);
        return n;
      };
      const score = read('overall');
      const metrics: Record<string, number> = { original: read('original') };
      let total = 0;
      for (const [group, subjects] of Object.entries(groups)) {
        let count = 0, sum = 0;
        for (const [key, [, n]] of Object.entries(subjects)) {
          count += n;
          metrics[key] = read(key);
          sum += metrics[key] * n;
        }
        metrics[group] = read(group);
        if (Math.abs(sum / count - metrics[group]) > 0.101) throw new Error('JMMMU: inconsistent ' + group);
        total += count * metrics[group];
      }
      if (Math.abs(total / 1320 - score) > 0.101) throw new Error('JMMMU: inconsistent overall score');
      return { model, setting: textOnly ? 'Text only' : undefined, score, metrics, params: size ? +size[1] : undefined };
    });
    return verifyRows(rows, 19, 'JMMMU');
  },
};
export default board;
