import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables, ghRaw } from './big-bench-extra-hard.ts';
const feed = ghRaw('Toloka/CardHistory-Fraud', 'README.md');
const board: Leaderboard = {
  benchmark: 'cardhistory-fraud', url: 'https://github.com/Toloka/CardHistory-Fraud', feed,
  terms: 'Official published baseline results, credited to Toloka. Dataset and repository licenses apply.',
  parts: { withoutProbes: 'Without probes', blocked: 'With blocked-card attempts', rarer: 'Rarer fraud', fixed: 'Alert line fixed in advance' },
  stats: {
    parametersWithoutEmbeddings: { name: 'Parameters without embedding tables', unit: 'millions' },
    parametersWithEmbeddings: { name: 'Parameters including embedding tables', unit: 'millions' },
    cpuTimeMs: { name: 'CPU time per transaction', unit: 'ms', better: 'lower', note: 'The architecture median covers 100 single-window calls on one thread and excludes preprocessing.' },
  },
  async fetch() {
    const tables = mdTables(await fetchText(feed));
    const specs = tables.find(t => t.head[2] === 'Parameters (without / with embedding tables)' && t.head[3] === 'CPU time per transaction (1 thread)');
    const byArchitecture = new Map<string, Record<string, number>>();
    for (const [label, , params, cpu] of specs?.rows ?? []) {
      const pair = params?.match(/^([\d.]+)M \/ ([\d.]+)M$/);
      const latency = cpu?.match(/^([\d.]+) ms$/);
      if (byArchitecture.has(label)) throw new Error('Duplicate CardHistory architecture');
      byArchitecture.set(label, {
        ...(pair ? { parametersWithoutEmbeddings: Number(pair[1]), parametersWithEmbeddings: Number(pair[2]) } : {}),
        ...(latency ? { cpuTimeMs: Number(latency[1]) } : {}),
      });
    }
    const t = tables.find(t => t.head[1] === 'Headline');
    if (!t) throw new Error('CardHistory-Fraud baselines missing');
    return t.rows.map(r => {
      const values = r.slice(1).map(Number);
      if (values.length !== 5 || !values.every(Number.isFinite)) throw new Error('Invalid fraud result');
      const architecture = r[0].replace(/, (?:distilled from Teacher 5M|trained on the labels alone)$/, '');
      return { model: r[0], score: values[0], metrics: { ...byArchitecture.get(architecture), withoutProbes: values[1], blocked: values[2], rarer: values[3], fixed: values[4] } };
    });
  },
};
export default board;
