import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.267.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2407.18961';

function mapModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (/^GPT-4o$/i.test(s)) return 'GPT-4o-2024-05-13';
  if (/^GPT-4o-mini$/i.test(s)) return 'GPT-4o-mini-2024-07-18';
  if (/^GPT-4-Turbo$/i.test(s)) return 'GPT-4-turbo-2024-04-09';
  if (/^GPT-3\.5-Turbo$/i.test(s)) return 'GPT-3.5-turbo-0125';
  if (/^Gemini-1\.5-pro$/i.test(s)) return 'Gemini 1.5 Pro (0409 snapshot)';
  if (/^Gemini-1\.0-pro$/i.test(s)) return 'Gemini-1.0-Pro';
  if (/^Claude3 Opus$/i.test(s)) return 'Claude-3-opus-20240229';
  if (/^Claude3 Sonnet$/i.test(s)) return 'Claude-3-sonnet-20240229';
  if (/^Claude3 Haiku$/i.test(s)) return 'Claude-3-haiku-20240307';
  if (/^Mixtral-8x22B-v0\.1$/i.test(s)) return 'Mixtral-8x22B-Instruct-v0.1';
  if (/^Mixtral-8x7B-v0\.1$/i.test(s)) return 'Mixtral-8x7B-Instruct-v0.1';
  if (/^Mistral-7B-v0\.2$/i.test(s)) return 'Mistral-7B-Instruct-v0.2';
  if (/^Phi-3-mini4K-instruct$/i.test(s)) return 'Phi-3-mini-4k-instruct';
  if (/^Openfunctions-v2$/i.test(s)) return 'gorilla-openfunctions-v2';
  if (/^Hermes-2-Pro-Mistral-7B$/i.test(s)) return 'Hermes-2-Pro-Mistral-7B';
  if (/^Command R$/i.test(s)) return 'c4ai-command-r-v01';
  if (/^LLama2-70B$/i.test(s)) return 'Llama-2-70b-chat-hf';
  if (/^Llama2-13B$/i.test(s)) return 'Llama-2-13b-chat-hf';
  if (/^Llama2-7B$/i.test(s)) return 'Llama-2-7b-chat-hf';
  return s;
}

function parseCell(tok: string): number | undefined {
  if (/^N\/A$/i.test(tok)) return undefined;
  const v = Number(tok.replace(/\*+$/, ''));
  return Number.isFinite(v) ? v : undefined;
}

export default {
  benchmark: 'mmau-agent',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MMAU (Findings of NAACL 2025, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    problemSolving: { name: 'Problem-Solving (w/o Tool-Use)', group: 'Capability', unit: '%', better: 'higher' },
    problemSolvingTool: { name: 'Problem-Solving (w/ Tool-Use)', group: 'Capability', unit: '%', better: 'higher' },
    understanding: { name: 'Understanding', group: 'Capability', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', group: 'Capability', unit: '%', better: 'higher' },
    planning: { name: 'Planning', group: 'Capability', unit: '%', better: 'higher' },
    selfCorrect: { name: 'Self-Correction (w/o Tool-Use)', group: 'Capability', unit: '%', better: 'higher' },
    selfCorrectTool: { name: 'Self-Correction (w/ Tool-Use)', group: 'Capability', unit: '%', better: 'higher' },
    toolUse: { name: 'Tool-use', group: 'Domain', unit: '%', better: 'higher' },
    dag: { name: 'DAG QA', group: 'Domain', unit: '%', better: 'higher' },
    dsMl: { name: 'DS & ML', group: 'Domain', unit: '%', better: 'higher' },
    codeContests: { name: 'CodeContests', group: 'Domain', unit: '%', better: 'higher' },
    math: { name: 'Math', group: 'Domain', unit: '%', better: 'higher' },
  },
  headline:
    'Mean capability score (%) averaging the five universal agent capabilities evaluated for all 19 models in Table 3 of the MMAU paper (Findings of NAACL 2025): Understanding, Reasoning, Planning, Problem-Solving (without Tool-Use), and Self-Correction (without Tool-Use), with Tool-Use capability and Table 2 domain scores in parts. Exact model checkpoints follow Table 5. Higher is better.',
  aliases: {
    'GPT-4o-2024-05-13': 'gpt-4o-may-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'GPT-4-turbo-2024-04-09': 'gpt-4-turbo-apr-2024',
    'GPT-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'Gemini-1.0-Pro': 'gemini-1-0-pro',
    'Claude-3-opus-20240229': 'claude-3-opus',
    'Claude-3-sonnet-20240229': 'claude-3-sonnet',
    'Claude-3-haiku-20240307': 'claude-3-haiku',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Mistral-7B-Instruct-v0.2': 'mistral-7b-instruct-v0-2',
    'Phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    'Hermes-2-Pro-Mistral-7B': 'hermes-2-pro-mistral-7b',
    'c4ai-command-r-v01': 'command-r-03-2024',
    'Llama-2-70b-chat-hf': 'llama-2-chat-70b',
    'Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'Llama-2-7b-chat-hf': 'llama-2-chat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec2 = sliceBetween(text, /Table 2:\s*Domain-centric evaluation results/i, /4\.2\s+Capability-centric/i, 4500);
    const sec3 = sliceBetween(text, /Table 3:\s*Capability-centric evaluation results/i, /Mixtral-8x22B, saw/i, 5000);

    const rowRe = /^\s*(.+?)\s{2,}((?:N\/A|\d+(?:\.\d+)?\*?)(?:\s+(?:N\/A|\d+(?:\.\d+)?\*?)){4,6})\s*$/;
    const domains = new Map<string, (number | undefined)[]>();
    for (const line of sec2.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 5) continue;
      domains.set(mapModel(m[1]), toks.map(parseCell));
    }
    if (domains.size !== 19) throw new Error(`mmau-agent: expected 19 rows in Table 2, got ${domains.size}`);

    const rows: LeaderboardRow[] = [];
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 7) continue;
      const model = mapModel(m[1]);
      const [psNoTool, psTool, und, reas, plan, scNoTool, scTool] = toks.map(parseCell);
      if (
        psNoTool === undefined ||
        und === undefined ||
        reas === undefined ||
        plan === undefined ||
        scNoTool === undefined
      ) {
        throw new Error(`mmau-agent: missing capability score for ${model}`);
      }
      const dom = domains.get(model);
      if (!dom) throw new Error(`mmau-agent: missing Table 2 entry for ${model}`);
      const [toolUse, dag, dsMl, codeContests, math] = dom;
      const metrics: Record<string, number> = {
        problemSolving: psNoTool,
        understanding: und,
        reasoning: reas,
        planning: plan,
        selfCorrect: scNoTool,
      };
      if (psTool !== undefined) metrics.problemSolvingTool = psTool;
      if (scTool !== undefined) metrics.selfCorrectTool = scTool;
      if (toolUse !== undefined) metrics.toolUse = toolUse;
      if (dag !== undefined) metrics.dag = dag;
      if (dsMl !== undefined) metrics.dsMl = dsMl;
      if (codeContests !== undefined) metrics.codeContests = codeContests;
      if (math !== undefined) metrics.math = math;

      rows.push({
        model,
        score: round((psNoTool + und + reas + plan + scNoTool) / 5, 2),
        metrics,
      });
    }

    if (rows.length !== 19) throw new Error(`mmau-agent: expected 19 rows in Table 3, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
