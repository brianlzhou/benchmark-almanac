// EMemBench tests episodic memory in interactive Jericho text games and Crafter visual games by
// generating verifiable questions from each agent's own interaction trajectory. Table 3 reports
// accuracy (%) across seven reasoning abilities plus Overall ACC and Overall F1 for text-only
// games (3 models across 4 methods) and visual games (3 models across 2 methods), with only
// GPT-5.1 evaluated on both tracks. This importer reads the text-only Jericho games block (the
// first and larger block in Table 3, 12 rows), keeping the seven abilities in parts and Overall
// F1 as a stat.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-emnlp.905.pdf';

const abilities = [
  ['singleHop', 'Single-Hop'],
  ['multiHop', 'Multi-Hop'],
  ['induction', 'Induction'],
  ['spatial', 'Spatial'],
  ['temporal', 'Temporal'],
  ['logical', 'Logical'],
  ['adversarial', 'Adversarial'],
] as const;

const board: Leaderboard = {
  benchmark: 'emembench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.905/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.findings-emnlp.905/.',
  headline: 'Table 3 evaluates text-only (Jericho) and visual (Crafter) games separately with only one model on both, so the headline uses Overall ACC on the text-only Jericho games track.',
  harnesses: 'system',
  reference: ['In-context'],
  aliases: {
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
  },
  parts: Object.fromEntries(abilities.map(([k, name]) => [k, { name, group: 'Ability', unit: '%' }])),
  stats: {
    overallF1: { name: 'Overall F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 3: Main results under self-experience evaluation')[0]?.split('\f').at(-1) ?? '';
    const textPart = block.split('Text-only Games')[1]?.split('Visual Games')[0];
    if (!textPart?.includes('GPT-5.1') || !textPart.includes('Qwen3-32B')) {
      throw new Error('EMemBench Table 3 text-only block missing');
    }
    const methods: { method: string; vals: number[] }[] = [];
    for (const line of textPart.split('\n')) {
      const m = line.match(/(In-context|Mem0|LangMem|A-MEM)\s+((?:\d+\.\d+\s+){8}\d+\.\d+)\s*$/);
      if (!m) continue;
      methods.push({ method: m[1], vals: m[2].trim().split(/\s+/).map(Number) });
    }
    if (methods.length !== 12) {
      throw new Error(`EMemBench Table 3 changed: expected 12 text-only rows, got ${methods.length}`);
    }
    const models = ['GPT-5.1', 'Qwen2.5-32B-Instruct', 'Qwen3-32B'];
    const rows: LeaderboardRow[] = [];
    methods.forEach(({ method, vals }, idx) => {
      const model = models[Math.floor(idx / 4)];
      const metrics: Record<string, number> = { overallF1: vals[8] };
      abilities.forEach(([k], i) => { metrics[k] = vals[i]; });
      rows.push({
        model,
        harness: method,
        setting: 'Text-only games (Jericho)',
        score: vals[7],
        metrics,
      });
    });
    return checked(rows, 12);
  },
};

export default board;
