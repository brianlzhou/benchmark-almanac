import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

// ETH's original test split is 50,000 files. The separate line test samples
// 10,000 completions, so its two measures can only accompany a full Py150 run.
const site = 'https://microsoft.github.io/CodeXGLUE/';
const feed = site + 'webpage_files/participants/code_completion.json';
const repo = 'https://raw.githubusercontent.com/microsoft/CodeXGLUE/main/Code-Code/CodeCompletion-';
type Entry = {
  Model: string; Organization: string; url: string; 'Submission Date': string;
  'py150-Acc': number | string; 'py150-EM': number | string; 'py150-ES': number | string;
};
function pct(x: string | number) {
  if (!/^\d+(?:\.\d+)?$/.test(String(x)) || Number(x) > 100) throw new Error('Bad Py150 value');
  return Number(x);
}
async function baselines(task: 'token' | 'line') {
  const md = await fetchText(repo + task + '/README.md');
  const section = md.match(/^## Result\s+### py150\s+([\s\S]*?)^### javaCorpus/m)?.[1];
  const table = markdownTables(section ?? '');
  const token = task === 'token';
  if (table.length !== 1 || table[0][0].join('|') !== (token ? 'Model|Accuracy' : 'Model|EM|Edit similarity') ||
      !md.includes(token ? '50,000' : '10,000') || table[0].length !== 6) throw new Error('Changed Py150 protocol');
  return table[0].slice(1);
}

const board: Leaderboard = {
  benchmark: 'py150',
  url: site + '#LB-CodeCompletion',
  feed,
  terms: 'Microsoft publishes the CodeXGLUE submission table and reference baselines in the public project website and repository.',
  headline: 'Token accuracy on all 50,000 Py150 test files under the CodeXGLUE protocol. The line completion measures use 10,000 examples.',
  stats: {
    lineExact: { name: 'Line exact match', unit: '%', better: 'higher' },
    lineSimilarity: { name: 'Line edit similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const d = await fetchJson<{ code: number; data: Entry[] }>(feed);
    const rows: LeaderboardRow[] = [];
    const names = new Set<string>();
    if (d.code !== 0) throw new Error('No CodeXGLUE submissions');
    for (const r of d.data) {
      if (r['py150-Acc'] === '/') continue;
      const model = r.Model;
      const date = r['Submission Date'];
      if (!model || names.has(model) || !/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error('Unexpected Py150 submission');
      names.add(model);
      const metrics: Record<string, number> = {};
      if (r['py150-EM'] !== '/') metrics.lineExact = pct(r['py150-EM']);
      if (r['py150-ES'] !== '/') metrics.lineSimilarity = pct(r['py150-ES']);
      rows.push({ model, date, submitter: r.Organization, score: pct(r['py150-Acc']), metrics,
        ...(/^arxiv\.org\/abs\/\d+\.\d+$/.test(r.url) ? { link: 'https://' + r.url } : {}) });
    }
    const token = await baselines('token');
    const line = await baselines('line');
    // Three baselines have dated leaderboard entries. Verify their values before
    // importing the two remaining reference runs, whose submission dates are unknown.
    for (const [i, [t, acc]] of token.entries()) {
      const [l, em, es] = line[i];
      const model = ['LSTM + BPE', 'Transformer (12L)', 'GPT-2(12L)', 'CodeGPT', 'CodeGPT-adapted'][i];
      if (t !== (i === 2 ? 'GPT-2' : model) || l !== ['LSTM+BPE', 'Transformer', 'GPT-2', 'CodeGPT', 'CodeGPT-adapted'][i]) {
        throw new Error('Unknown CodeXGLUE reference model');
      }
      const score = pct(acc);
      const metrics = { lineExact: pct(em), lineSimilarity: pct(es) };
      const prior = rows.find(v => v.model === model);
      if (prior) {
        if (prior.score !== score || prior.metrics?.lineExact !== metrics.lineExact ||
            prior.metrics.lineSimilarity !== metrics.lineSimilarity) throw new Error('Conflicting Py150 results');
      } else if (i < 2) {
        rows.push({ model, score, metrics, submitter: 'CodeXGLUE Team' });
      } else throw new Error('Missing Py150 reference submission');
    }
    if (rows.length < 6) throw new Error('Incomplete Py150 submissions');
    return rows;
  },
};
export default board;
