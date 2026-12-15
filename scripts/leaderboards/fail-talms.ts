import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.149.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.14227';

export default {
  benchmark: 'fail-talms',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from FAIL-TaLMs (NAACL 2025, 2025.naacl-long.149, Table 1), licensed under CC BY 4.0.',
  parts: {
    info_aware: { name: 'Information Awareness (Under-Specified)', group: 'Awareness', unit: '%', better: 'higher' },
    tool_aware: { name: 'Tool Awareness (Unavailable Tools)', group: 'Awareness', unit: '%', better: 'higher' },
    tool_aware_nonrep: { name: 'Tool Awareness (Non-Replaceable)', group: 'Awareness', unit: '%', better: 'higher' },
    tool_aware_rep: { name: 'Tool Awareness (Replaceable)', group: 'Awareness', unit: '%', better: 'higher' },
    perfect_aware: { name: 'Awareness (Perfect Baseline)', group: 'Awareness', unit: '%', better: 'higher' },
  },
  stats: {
    pr_perfect: { name: 'Pass Rate (Perfect)', unit: '%', better: 'higher' },
    pr_underspec: { name: 'Pass Rate (Under-Specified)', unit: '%', better: 'higher' },
    pr_unavail: { name: 'Pass Rate (Unavailable Tools)', unit: '%', better: 'higher' },
    pr_notools: { name: 'Pass Rate (No Tools)', unit: '%', better: 'higher' },
    unexp_underspec: { name: 'Unexpected Success (Under-Specified)', unit: '%' },
  },
  headline:
    'Unweighted mean of Information Awareness (under-specified queries) and Tool Awareness (unavailable tools) accuracy (scaled from 0..1 to 0..100%) in the standalone Table 1 evaluation of FAIL-TaLMs (NAACL 2025). Higher is better. Pass rates and unexpected success are recorded in stats. Undated GPT-4o and Claude 3.5 Sonnet are guarded, and Qwen-72B-Instruct and Llama 8B/70B stay verbatim because exact generation versions are not named.',
  aliases: {
    'Llama 405B': 'llama-3-1-405b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Claude-3\.5-sonnet\s+GPT4o\s+Qwen-72B-Instruct/i, /Table 1:/i, 4000);
    const [topBlock, botBlock] = sec.split(/Llama 8B\s+Llama 70B\s+Llama 405B/i);
    if (!topBlock || !botBlock) throw new Error('fail-talms: failed to split Table 1 into two model blocks');

    const parseBlock = (block: string, modelNames: string[]): LeaderboardRow[] => {
      const settings = new Map<string, (number | null)[]>();
      for (const line of block.split(/\r?\n/)) {
        const m = line.match(/^\s*(Perfect|Under-specified|Unavailable tools|non-replaceable|replaceable|No-tools)\s+(.+?)\s*$/);
        if (!m) continue;
        const toks = m[2].trim().split(/\s+/);
        if (toks.length !== 12) continue;
        settings.set(
          m[1],
          toks.map((t) => (t === '-' ? null : Number(t))),
        );
      }
      if (settings.size !== 6) throw new Error(`fail-talms: expected 6 settings in block, got ${settings.size}`);

      const out: LeaderboardRow[] = [];
      for (let i = 0; i < 3; i++) {
        const base = i * 4;
        const pct = (key: string, off: number) => round(settings.get(key)![base + off]! * 100, 1);
        const infoAware = pct('Under-specified', 1);
        const toolAware = pct('Unavailable tools', 1);
        const model = guardSnapshot(modelNames[i]);
        out.push({
          model,
          score: round((infoAware + toolAware) / 2, 1),
          metrics: {
            info_aware: infoAware,
            tool_aware: toolAware,
            tool_aware_nonrep: pct('non-replaceable', 1),
            tool_aware_rep: pct('replaceable', 1),
            perfect_aware: pct('Perfect', 1),
            pr_perfect: pct('Perfect', 0),
            pr_underspec: pct('Under-specified', 0),
            pr_unavail: pct('Unavailable tools', 0),
            pr_notools: pct('No-tools', 0),
            unexp_underspec: pct('Under-specified', 2),
          },
        });
      }
      return out;
    };

    const rows = [
      ...parseBlock(topBlock, ['Claude-3.5-sonnet', 'GPT-4o', 'Qwen-72B-Instruct']),
      ...parseBlock(botBlock, ['Llama 8B', 'Llama 70B', 'Llama 405B']),
    ];
    if (rows.length !== 6) throw new Error(`fail-talms: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
