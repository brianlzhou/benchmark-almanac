// Microsoft, CompactionBench, Table 3. Each column covers all eight tasks.
// Tables 4 and 5 are sensitivity studies outside the main experiment.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.microsoft.com/en-us/research/wp-content/uploads/2026/10/CompactionBench_preprint.pdf';
const board: Leaderboard = {
  benchmark: 'compactionbench', feed, url: 'https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/',
  static: 'paper', harnesses: 'system',
  terms: 'Microsoft Research publishes Table 3 in its public preprint.',
  headline: 'Task accuracy weighted by repository test count, across eight release transitions and five trials per task.',
  stats: {
    compactions: { name: 'Compactions per trial', unit: 'count' },
    peak: { name: 'Maximum compactions', unit: 'count' },
    input: { name: 'Input tokens', unit: 'millions' },
    cached: { name: 'Cached input tokens', unit: 'millions' },
    growth: { name: 'Token growth per turn', unit: 'thousands' },
    compCost: { name: 'Compaction cost', unit: 'usd', better: 'lower' },
    duration: { name: 'Task completion time', unit: 'minutes', better: 'lower' },
    compTime: { name: 'Compaction time', unit: 'seconds', better: 'lower' },
    overlap: { name: 'Overlapped compaction', unit: '%', better: 'higher' },
  },
  async fetch() {
    const src = await pdfText(feed);
    const section = src.match(/Table 3: End-to-end evaluation on [^\n]+with GPT-5\.6 Sol\.[\s\S]+?Overlapped compaction \(%\)[^\n]*/)?.[0];
    const lines = section?.split('\n').map(s => s.replace(/\s+/g, ' ').trim()) ?? [];
    const methods = ['Sync-H','Sync-L','Async-L','Prune-H','Prune-L','PEC','APEC'];
    if (!lines.some(s => s.endsWith(methods.join(' '))) || !src.includes('five repeated trials') ||
        !src.includes('extra-high reasoning effort') || !src.includes('eight release transitions')) {
      throw new Error('Review CompactionBench Table 3 and protocol');
    }
    const values = (name: string) => {
      const hit = lines.filter(s => s.startsWith(name + ' '));
      const fields = hit[0]?.slice(name.length + 1).split(' ') ?? [];
      if (hit.length !== 1 || fields.length !== methods.length || !fields.every(s => /^\d+(?:\.\d+)?$/.test(s))) {
        throw new Error('Malformed CompactionBench row ' + name);
      }
      return fields.map(Number);
    };
    const score = values('[M1] Task accuracy (%)');
    const cost = values('[M2] Total cost ($)');
    const output = values('Total output tokens (K)');
    const other = {
      compactions: values('Compactions/trial'), peak: values('Max. compactions'),
      input: values('Total input tokens (M)'), cached: values('Total cached input tokens (M)'),
      growth: values('Token growth/LLM turn (K)'), compCost: values('Compaction cost ($)'),
      duration: values('[M3] Task completion time (min)'), compTime: values('Compaction time (s)'),
      overlap: values('Overlapped compaction (%)'),
    };
    return methods.map((method, j) => ({
      model: 'GPT-5.6 Sol', harness: 'OpenClaude', setting: method + ', extra-high reasoning, 400K context',
      trials: 5, score: score[j], cost: cost[j], tokens: Math.round(output[j] * 1000),
      metrics: Object.fromEntries(Object.entries(other).map(([k, v]) => [k, v[j]])),
    }));
  },
};
export default board;
