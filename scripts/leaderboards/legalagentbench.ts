// LegalAgentBench tests tool-augmented agents on 300 Chinese legal tasks spanning 1-hop to 5-hop
// reasoning and legal writing. Table 3 reports success rates (0 to 1, scaled to percent here) and
// total tokens across all 300 tasks for eight LLMs run with Plan-and-Solve (P-S), Plan-and-Execute
// (P-E), and ReAct. Section 4.1.1 specifies exact API snapshots for Claude, GPT-3.5, GPT-4o-mini,
// and GPT-4o, and specifies LLaMA3.1-8B-Instruct.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.116.pdf';

const modelMap: Record<string, string> = {
  'GLM-4': 'GLM-4',
  'GLM-4-Plus': 'GLM-4-Plus',
  'LLaMa3.1-8B': 'LLaMA3.1-8B-Instruct',
  'Qwen-max': 'Qwen-Max',
  'Claude-sonnet': 'claude-3-5-sonnet-20241022',
  'GPT-3.5': 'gpt-3.5-turbo-1106',
  'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
  'GPT-4o': 'gpt-4o-2024-08-06',
};

const methodNames: Record<string, string> = {
  'P-S': 'Plan-and-Solve',
  'P-E': 'Plan-and-Execute',
  ReAct: 'ReAct',
};

const partsList = [
  ['hop1', '1-hop'],
  ['hop2', '2-hop'],
  ['hop3', '3-hop'],
  ['hop4', '4-hop'],
  ['hop5', '5-hop'],
  ['writing', 'Writing'],
] as const;

const board: Leaderboard = {
  benchmark: 'legalagentbench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.116/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.116/.',
  aliases: {
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
  },
  parts: Object.fromEntries(partsList.map(([k, name]) => [k, { name, group: 'Task type', unit: '%' }])),
  stats: {
    totalTokens: { name: 'Tokens per task', unit: 'tokens', better: 'lower', note: 'Total tokens reported in Table 3 divided by the 300 benchmark tasks.' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 3: The success rate of different baselines on LegalAgentBench.')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('GLM-4-Plus') || !block.includes('Tokens')) {
      throw new Error('LegalAgentBench Table 3 missing');
    }
    const parsed: { method: string; vals: number[]; tokens: number }[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/\b(P-S|P-E|ReAct)\s+((?:0\.\d{4}\s+){7})([\d,]+)\s*$/);
      if (!m) continue;
      parsed.push({
        method: m[1],
        vals: m[2].trim().split(/\s+/).map(Number),
        tokens: Number(m[3].replace(/,/g, '')),
      });
    }
    if (parsed.length !== 24) {
      throw new Error(`LegalAgentBench Table 3 changed: expected 24 rows, got ${parsed.length}`);
    }
    const order = ['GLM-4', 'GLM-4-Plus', 'LLaMa3.1-8B', 'Qwen-max', 'Claude-sonnet', 'GPT-3.5', 'GPT-4o-mini', 'GPT-4o'];
    const rows: LeaderboardRow[] = [];
    parsed.forEach((entry, idx) => {
      const rawModel = order[Math.floor(idx / 3)];
      const model = modelMap[rawModel];
      const metrics: Record<string, number> = {
        totalTokens: Math.round(entry.tokens / 300),
      };
      partsList.forEach(([k], i) => {
        metrics[k] = Number((entry.vals[i] * 100).toFixed(2));
      });
      rows.push({
        model,
        setting: methodNames[entry.method],
        score: Number((entry.vals[6] * 100).toFixed(2)),
        metrics,
      });
    });
    return checked(rows, 24);
  },
};

export default board;
