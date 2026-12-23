// node scripts/review-single-board-models.ts
// Read the local discovery snapshot. Print possible family updates for a person to verify.
import { pendingModelWatch } from './lib/discover/pending-models.ts';
import { makeResolver } from './lib/models.ts';
import { readScores } from './lib/scores.ts';
import { dataPath, readJson } from './lib/util.ts';

const source = readJson<Pick<Parameters<typeof pendingModelWatch>[0], 'updated' | 'seen' | 'items' | 'dismissed'>>(
  dataPath('discovered-models.json'));
const labels = readJson<{ name: string; aliases?: string[] }[]>(dataPath('models.json'));
const categories = new Map(readJson<{ id: string; category: string }[]>(dataPath('benchmarks.json')).map(b => [b.id, b.category]));
const { boards: aliases } = readJson<{ boards: Record<string, Record<string, string>> }>(dataPath('board-aliases.json'));
const { boards, others } = readScores();
const resolve = makeResolver();
const watch = pendingModelWatch({ ...source, labels, boards, categories, aliases, others: others ?? [], known: n => !!resolve(n) });
console.log(JSON.stringify(watch, null, 2));
