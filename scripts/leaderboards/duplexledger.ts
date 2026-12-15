// DuplexLedger tests full-duplex interaction and memory in spoken conversations.
// Table 3 presents both dimensions. Its first performance metric is conditional full-duplex success.
// The preceding challenge realization rate measures exposure, and the paper excludes it from performance rankings.
import type { Leaderboard, BoardPart } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2610.27581';
const interaction = ['RCR', 'cFD', 'Early', 'Pre-end', 'Win-Intr.', 'Stop@0.8', 'Stop (s)'];
const memory = ['Resp.', 'Latest', 'Stale', 'D-Adopt', 'D-Rej.', 'Final'];
const lowerParts = new Set(['Early', 'Pre-end', 'Win-Intr.', 'Stale', 'D-Adopt']);
const parts: Record<string, BoardPart> = {};
for (const name of [...interaction.slice(1, 6), ...memory]) {
  parts[name] = {
    name,
    group: memory.includes(name) ? 'Memory fidelity' : 'Full-duplex interaction',
    better: lowerParts.has(name) ? 'lower' : 'higher',
  };
}
const board: Leaderboard = {
  benchmark: 'duplexledger', static: 'paper', feed, url: feed, terms: PAPER_TERMS + ' https://arxiv.org/licenses/', parts,
  stats: {
    speechDuration: { name: 'Assistant speech duration', unit: 'seconds', note: 'Table 15 reports the mean decoded assistant speech duration per sample across 1,094 sessions.' },
    legacyTokenF1: { name: 'Legacy token F1', unit: '%', better: 'higher', note: 'Table 18 reports answer overlap separately from final-state fact coverage.' },
    RCR: { name: 'Challenge realization rate', unit: '%', better: 'higher' },
    'Stop (s)': { name: 'Stop latency', unit: 'seconds', better: 'lower' },
  },
  headline: 'The paper reports no overall score, so the headline is conditional full-duplex success on realized challenges.',
  aliases: { 'MiniCPM -o 4.5': 'minicpm-o-4-5' },
  async fetch() {
    const tables = paperTables(await paperHtml(feed)).map(grid);
    const results = new Map<string, Record<string,number>>();
    for (const [section, labels] of [['(a) Full-duplex interaction', interaction], ['(b) Memory fidelity', memory]] as const) {
      const table = tables.find(t => t[0][0] === section);
      const headers = table?.[1].slice(1);
      if (!table || !headers || headers.length !== labels.length || labels.some((l,i) => !headers[i].startsWith(l))) throw Error('Missing ' + section);
      for (const [model, ...cells] of table.slice(2)) {
        const metrics = results.get(model) ?? {};
        if (cells.length !== labels.length || cells.some(c => !c || !Number.isFinite(Number(c)))) throw Error('Invalid metrics for ' + model);
        labels.forEach((label,i) => {
          metrics[label] = Number(cells[i]);
        });
        results.set(model, metrics);
      }
    }
    const runtime = tables.find(t => t[0][8] === 'Speech duration (s)' && t[0][4]?.startsWith('Conditional cFD'));
    const overlap = tables.find(t => t[0][4]?.startsWith('Legacy token ') && t[0][3]?.startsWith('Summary fact coverage'));
    if (!runtime || !overlap) throw Error('Missing DuplexLedger Tables 15 or 18');
    return checked(Array.from(results, ([model, metrics]) => {
      if (Object.keys(metrics).length !== interaction.length + memory.length) throw Error('Incomplete interaction and memory row');
      // Appendix D.1 and H.1 name the one PersonaPlex model in the five-model experiment.
      const label = model === 'PersonaPlex' ? 'PersonaPlex -7B-v1' : model;
      const time = runtime.slice(1).find(r => r[0] === label);
      const memoryRow = overlap.slice(1).find(r => r[0] === label);
      if (!time || !memoryRow || Number(time[3]) !== metrics.RCR || Number(time[4]) !== metrics.cFD ||
          Number(memoryRow[1]) !== metrics['D-Adopt'] || Number(memoryRow[2]) !== metrics['D-Rej.'] ||
          Number(memoryRow[3]) !== metrics.Final || !/^\d+\.\d+$/.test(time[8]) || !/^\d+\.\d+$/.test(memoryRow[4])) {
        throw Error('DuplexLedger appendix mismatch for ' + model);
      }
      metrics.speechDuration = Number(time[8]);
      metrics.legacyTokenF1 = Number(memoryRow[4]);
      return { model, score: metrics.cFD, metrics };
    }), 5);
  },
};
export default board;
