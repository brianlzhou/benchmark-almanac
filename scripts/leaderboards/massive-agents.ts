import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.1099.pdf';

// Exact release dates verified in Table 1 (DoR column):
// Claude 3.5 Sonnet (06/24), Claude 3.5 v2 Sonnet (10/24), Claude 3.5 Haiku (10/24),
// Command R (08/24), Command R+ (08/24), Mistral 7B (09/23, Instruct vs Base not specified so guarded).
const MODEL_MAP: Record<string, string> = {
  'Claude 3.5 Sonnet': 'claude-3-5-sonnet-20240620',
  'Claude 3.5 v2 Sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'Claude 3.5 Haiku': 'claude-3-5-haiku-20241022',
  'Command R': 'c4ai-command-r-08-2024',
  'Command R+': 'Command R+',
  'Mistral 7B': 'Mistral-7B (version unspecified)',
  'Mixtral 8x7B': 'Mixtral-8x7B-Instruct-v0.1',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Llama 3.1 70B': 'Llama-3.1-70B-Instruct',
  'Llama 3.1 405B': 'Llama 3.1-405B',
  'Llama 3.2 1B': 'Llama 3.2 1B',
  'Llama 3.2 3B': 'Llama-3.2-3B-Instruct',
  'Llama 3.2 11B': 'Llama-3.2-11B-Vision-Instruct',
  'Nova Micro': 'Amazon Nova Micro',
  'Nova Lite': 'Amazon Nova Lite',
  'Nova Pro': 'Amazon Nova Pro',
  'Nova Premier': 'Amazon Nova Premier',
};

function parseRotatedAverage(section: string): Map<string, number> {
  const lines = section.split(/\r?\n/);
  const langIdx = lines.findIndex((l) => /^\s*Language\s*$/.test(l));
  if (langIdx < 1) throw new Error('massive-agents: Language header not found');
  const avgIdx = lines.findIndex((l, i) => i > langIdx && /^\s*Average\s+/.test(l));
  if (avgIdx < 0) throw new Error('massive-agents: Average row not found');

  const headerTokens: { x: number; name: string }[] = [];
  for (let i = Math.max(0, langIdx - 4); i < langIdx; i++) {
    const line = lines[i].replace(/\f/g, ' ');
    for (const m of line.matchAll(/[A-Za-z0-9][A-Za-z0-9.+_-]*(?: [A-Za-z0-9.+_-]+)*/g)) {
      const name = cleanCell(m[0]);
      if (!name || /^\d+$/.test(name)) continue;
      headerTokens.push({ x: m.index ?? 0, name });
    }
  }
  headerTokens.sort((a, b) => a.x - b.x);
  const nums = lines[avgIdx].trim().split(/\s+/).slice(1).map(Number).filter((n) => Number.isFinite(n));
  if (headerTokens.length !== 21 || nums.length !== 21) {
    throw new Error(`massive-agents: expected 21 columns and 21 averages, got ${headerTokens.length} and ${nums.length}`);
  }
  const map = new Map<string, number>();
  for (let i = 0; i < 21; i++) map.set(headerTokens[i].name, nums[i]);
  return map;
}

const board: Leaderboard = {
  benchmark: 'massive-agents',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.1099/',
  feed: FEED,
  terms: 'Tables 5, 6, 7, and 8 from the MASSIVE-Agents Findings of EMNLP 2025 paper (2025.findings-emnlp.1099, ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged Abstract Syntax Tree (AST) accuracy (%) across 52 languages on the 10k benchmark split under BFCL zero-shot and custom one-shot prompts from Tables 5 and 7, with Function Selection Accuracy (FSA) from Tables 6 and 8 in stats.',
  stats: {
    fsa: { name: 'Function Selection Accuracy (FSA)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t5 = sliceBetween(text, /20205\s*\f/, /Table 5:\s*BFCL zero-shot prompt on 10k split/, 20000);
    const t6 = sliceBetween(text, /20206\s*\f/, /Table 6:\s*BFCL zero-shot prompt on 10k split/, 20000);
    const t7 = sliceBetween(text, /20207\s*\f/, /Table 7:\s*Custom one-shot prompt on 10k split/, 20000);
    const t8 = sliceBetween(text, /20208\s*\f/, /Table 8:\s*Custom one-shot prompt on 10k split/, 20000);

    const ast0 = parseRotatedAverage(t5);
    const fsa0 = parseRotatedAverage(t6);
    const ast1 = parseRotatedAverage(t7);
    const fsa1 = parseRotatedAverage(t8);

    const rows: LeaderboardRow[] = [];
    for (const [setting, astMap, fsaMap] of [
      ['BFCL 0-shot', ast0, fsa0],
      ['Custom 1-shot', ast1, fsa1],
    ] as const) {
      for (const [name, ast] of astMap.entries()) {
        if (isRefRow(name)) continue;
        const fsa = fsaMap.get(name);
        rows.push({
          model: MODEL_MAP[name] ?? guardSnapshot(name),
          setting,
          score: ast,
          metrics: fsa !== undefined ? { fsa } : undefined,
        });
      }
    }
    if (rows.length < 40) throw new Error(`massive-agents: expected >=40 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
