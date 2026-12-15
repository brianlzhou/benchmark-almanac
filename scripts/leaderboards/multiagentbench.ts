// The source reports no overall score. The headline is the plain mean of the 6 parts, computed by
// this importer. MultiAgentBench evaluates multi-agent cooperation and competition across six
// scenarios (Research, Minecraft, Database, Coding, Bargaining, and WereWolf) using the MARBLE
// framework. Table 1 reports average Task Score (TS, %) and Coordination Score (CS, %) for five
// language models across all six scenarios. This importer computes the plain mean of Task Score
// across all six scenarios as the headline, keeps each scenario's Task Score in parts, and stores
// the six-scenario mean Coordination Score as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.421.pdf';

const scenarios = [
  ['research', 'Research'],
  ['minecraft', 'Minecraft'],
  ['database', 'Database'],
  ['coding', 'Coding'],
  ['bargaining', 'Bargaining'],
  ['werewolf', 'WereWolf'],
] as const;

const modelMap: Record<string, string> = {
  'Meta-Llama-3.1-8B': 'Meta-Llama-3.1-8B-Instruct-Turbo',
  'Meta-Llama-3.1-70B': 'Meta-Llama-3.1-70B-Instruct-Turbo',
  'Meta-Llama-3.3-70B': 'Meta-Llama-3.3-70B-Instruct-Turbo',
  'gpt3.5-turbo': 'gpt-3.5-turbo',
  'gpt-4o-mini': 'gpt-4o-mini',
};

const board: Leaderboard = {
  benchmark: 'multiagentbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.421/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.421/.',
  headline: 'The paper reports no overall score, so this is the plain mean of Task Score (%) across the six MultiAgentBench scenarios in Table 1.',
  reference: ['MARBLE'],
  aliases: {
    'Meta-Llama-3.1-8B-Instruct-Turbo': 'llama-3-1-8b',
    'Meta-Llama-3.1-70B-Instruct-Turbo': 'llama-3-1-70b-instruct',
    'Meta-Llama-3.3-70B-Instruct-Turbo': 'llama-3-3-70b-instruct',
  },
  parts: Object.fromEntries(scenarios.map(([k, name]) => [k, { name, group: 'Scenario', unit: '%' }])),
  stats: {
    meanCoord: { name: 'Mean Coordination Score (6 scenarios)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Average Task Score (TS) (%) and the Coordination Score')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('Research') || !block.includes('WereWolf')) {
      throw new Error('MultiAgentBench Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^(Meta-Llama-3\.\d-\d+B|gpt3\.5-turbo|gpt-4o-mini)\s+((?:\d+\.\d{2}\s+){11}\d+\.\d{2})$/);
      if (!m) continue;
      const model = modelMap[m[1]];
      const vals = m[2].trim().split(/\s+/).map(Number);
      const tss = scenarios.map((_, i) => vals[i * 2]);
      const css = scenarios.map((_, i) => vals[i * 2 + 1]);
      const avg = (xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));
      const metrics: Record<string, number> = { meanCoord: avg(css) };
      scenarios.forEach(([k], i) => { metrics[k] = tss[i]; });
      rows.push({
        model,
        harness: 'MARBLE',
        score: avg(tss),
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
