import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.986.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2501.16050';

// Column order in Table 2 (verified from header & Section 4.1.1)
const MODELS = [
  'o1-mini',
  guardSnapshot('GPT-4o-mini'),
  guardSnapshot('GPT-4o'),
  guardSnapshot('GPT-4-turbo'),
  guardSnapshot('DeepSeek-V3'),
  guardSnapshot('DeepSeek-R1'),
  'Claude-3.5-sonnet-20240620',
  'Qwen-Plus-1220',
] as const;

const REPO_KEYS: Record<string, string> = {
  promise: 'promise',
  'table-module': 'tableModule',
  'double-buffer': 'doubleBuffer',
  decorator: 'decorator',
  'producer-consumer': 'producerConsumer',
  'double-dispatch': 'doubleDispatch',
  'partial-response': 'partialResponse',
  converter: 'converter',
  caching: 'caching',
  'unit-of-work': 'unitOfWork',
  'game-loop': 'gameLoop',
  'type-object': 'typeObject',
  bytecode: 'bytecode',
};

export default {
  benchmark: 'transrepo-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TRANSREPO-BENCH (ACL Anthology 2025.findings-emnlp.986, Table 2), licensed under CC BY 4.0.',
  headline:
    'Average Unit Test Pass Rate (%) across all 13 Java-to-C# benchmark repositories from Table 2, with per-repository Unit Test Pass Rates in parts and Average Build Success Rate (%) as a stat. Section 4.1.1 specifies Claude-3.5-sonnet-20240620 and Qwen-plus-1220, while undated GPT-4o, GPT-4o-mini, GPT-4-turbo, DeepSeek-V3, and DeepSeek-R1 snapshots are guarded.',
  aliases: {
    'o1-mini': 'o1-mini',
    'Claude-3.5-sonnet-20240620': 'claude-3-5-sonnet',
  },
  parts: {
    promise: { name: 'promise', group: 'Repository' },
    tableModule: { name: 'table-module', group: 'Repository' },
    doubleBuffer: { name: 'double-buffer', group: 'Repository' },
    decorator: { name: 'decorator', group: 'Repository' },
    producerConsumer: { name: 'producer-consumer', group: 'Repository' },
    doubleDispatch: { name: 'double-dispatch', group: 'Repository' },
    partialResponse: { name: 'partial-response', group: 'Repository' },
    converter: { name: 'converter', group: 'Repository' },
    caching: { name: 'caching', group: 'Repository' },
    unitOfWork: { name: 'unit-of-work', group: 'Repository' },
    gameLoop: { name: 'game-loop', group: 'Repository' },
    typeObject: { name: 'type-object', group: 'Repository' },
    bytecode: { name: 'bytecode', group: 'Repository' },
  },
  stats: {
    avgBuildRate: {
      name: 'Average Build Success Rate',
      unit: '%',
      better: 'higher',
      note: 'Average fraction of compilable translated C# unit tests across the 13 repositories (Table 2).',
    },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Build\s+Success\s+Rate\s*\(%\)\s+Unit\s+Test\s+Pass\s+Rate\s*\(%\)/i,
      /Table 2:\s*Build rates \(%\)/i,
      5000,
    );

    const parsed = parsePdfRows(sec, { minNums: 16, maxNums: 16 });
    const repoRows = parsed.filter((r) => r.label.toLowerCase() in REPO_KEYS);
    // Note: parsePdfRows skips "Average" via isRefRow, so extract Average line directly
    const avgMatch = sec.match(/^\s*Average\s+((?:\d+(?:\.\d+)?\s+){15}\d+(?:\.\d+)?)\s*$/m);
    if (!avgMatch) {
      throw new Error('transrepo-bench: Average row not found in Table 2');
    }
    const avgNums = avgMatch[1].trim().split(/\s+/).map(Number);
    if (repoRows.length !== 13 || avgNums.length !== 16) {
      throw new Error(`transrepo-bench: expected 13 repo rows + 16 Average values, got ${repoRows.length} and ${avgNums.length}`);
    }

    return MODELS.map((model, idx) => {
      const metrics: Record<string, number> = {
        avgBuildRate: avgNums[idx],
      };
      for (const rr of repoRows) {
        const key = REPO_KEYS[rr.label.toLowerCase()];
        metrics[key] = rr.nums[8 + idx];
      }
      return {
        model,
        score: avgNums[8 + idx],
        metrics,
      };
    });
  },
} satisfies Leaderboard;
