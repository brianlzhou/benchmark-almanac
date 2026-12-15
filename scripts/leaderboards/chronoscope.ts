// ChronoScope measures multi-turn temporal scope stability over Wikidata-grounded question chains.
// Table 3 reports turn-level accuracy (Acc@1), final-turn accuracy (Final@1), strict chain accuracy
// (Chain@1), and present-biased drift (Drift) across Gold Context (oracle control), Self-Conditioned
// (realistic interactive multi-turn evaluation), and Questions Only (no-context lower bound).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2133.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-7B': 'Qwen2.5-7B-Instruct',
  'Qwen-3-4B': 'Qwen3-4B',
  'LLaMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Mistral-7B': 'Mistral-7B-Instruct',
  'Gemma-7B': 'Gemma-7B',
  'DeepSeek-V3': 'DeepSeek-V3',
  'ChatGPT-3.5': 'GPT-3.5-Turbo',
  'ChatGPT-4': 'GPT-4',
  'Gemini-2.5-Flash': 'Gemini-2.5-Flash',
};

const board: Leaderboard = {
  benchmark: 'chronoscope',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2133/',
  feed: FEED,
  terms: 'Table 3 from the ChronoScope ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot turn-level accuracy (Acc@1) in the Self-Conditioned multi-turn setting, where models condition on their own prior answers.',
  stats: {
    finalAt1: { name: 'Self-Conditioned Final@1', unit: '%', better: 'higher', note: 'Final-turn accuracy under self-conditioned multi-turn interaction.' },
    chainAt1: { name: 'Self-Conditioned Chain@1', unit: '%', better: 'higher', note: 'Strict chain accuracy requiring every evaluated turn in the chain to be correct.' },
    drift: { name: 'Self-Conditioned Drift', unit: '%', better: 'lower', note: 'Rate of present-biased substitutions on drift-eligible turns under self-conditioning.' },
    goldAccAt1: { name: 'Gold Context Acc@1', unit: '%', better: 'higher', note: 'Turn-level accuracy under the oracle Gold Context control where prior answers are replaced by gold answers.' },
    goldFinalAt1: { name: 'Gold Context Final@1', unit: '%', better: 'higher' },
    goldChainAt1: { name: 'Gold Context Chain@1', unit: '%', better: 'higher' },
    goldDrift: { name: 'Gold Context Drift', unit: '%', better: 'lower' },
    qOnlyAccAt1: { name: 'Questions Only Acc@1', unit: '%', better: 'higher', note: 'Lower-bound turn accuracy when prior conversational context is removed.' },
    qOnlyFinalAt1: { name: 'Questions Only Final@1', unit: '%', better: 'higher' },
    qOnlyChainAt1: { name: 'Questions Only Chain@1', unit: '%', better: 'higher' },
    qOnlyDrift: { name: 'Questions Only Drift', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Gold Context\s+Self-Conditioned\s+Questions Only/,
      /Table 3:\s*ChronoScope results under three evaluation settings/,
      3000,
    );
    const parsed = parsePdfRows(section, { minNums: 12, maxNums: 12 });
    const rows: LeaderboardRow[] = parsed.map(({ label, nums }) => {
      const [
        goldAcc, goldFinal, goldChain, goldDrift,
        selfAcc, selfFinal, selfChain, selfDrift,
        qAcc, qFinal, qChain, qDrift,
      ] = nums;
      const mapped = MODEL_MAP[label] ?? label;
      return {
        model: guardSnapshot(mapped),
        score: round(selfAcc * 100, 2),
        metrics: {
          finalAt1: round(selfFinal * 100, 2),
          chainAt1: round(selfChain * 100, 2),
          drift: round(selfDrift * 100, 2),
          goldAccAt1: round(goldAcc * 100, 2),
          goldFinalAt1: round(goldFinal * 100, 2),
          goldChainAt1: round(goldChain * 100, 2),
          goldDrift: round(goldDrift * 100, 2),
          qOnlyAccAt1: round(qAcc * 100, 2),
          qOnlyFinalAt1: round(qFinal * 100, 2),
          qOnlyChainAt1: round(qChain * 100, 2),
          qOnlyDrift: round(qDrift * 100, 2),
        },
      };
    });
    if (rows.length < 9) throw new Error(`ChronoScope: expected 9 rows in Table 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
