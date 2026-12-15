import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.30383';

const MODEL_MAP: Record<string, string> = {
  'Gemini-2.5-flash': 'Gemini 2.5 Flash',
  'Mistral-Large': 'Mistral Large',
  'Gemini-3p1-flash-lite': 'Gemini 3.1 Flash-Lite',
  'DeepSeek-v3.1': 'DeepSeek-V3.1',
  'Qwen3-32B': 'Qwen3-32B',
  'Claude-Opus': 'Claude Opus (version unspecified)',
  'Llama-3.1-70B': 'Llama 3.1 70B Instruct',
  'Gemini-3-flash': 'Gemini 3 Flash',
  'Claude-Sonnet': 'Claude Sonnet (version unspecified)',
  'GLM-4.6': 'GLM-4.6',
  'GPT-5-mini': 'GPT-5 Mini',
  'GPT-5': 'GPT-5',
  'Qwen3.5-27B': 'Qwen3.5-27B',
};

function normalizeMathDigits(s: string | undefined): string {
  if (!s) return '';
  return s.replace(/[\u{1D7CE}-\u{1D7FF}]/gu, (ch) => {
    const cp = ch.codePointAt(0)!;
    // Mathematical bold/double-struck/sans-serif/monospace digits are blocks of 10 starting at 0x1D7CE.
    return String((cp - 0x1d7ce) % 10);
  });
}

export default {
  benchmark: 'principal-loyalty',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Principal Loyalty Benchmark (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY 4.0.`,
  headline:
    'Multi-seed aggregate harm rate (%, mean over five paired evaluation seeds, lower is better) on the 36-item core benchmark from Table 3, with single-seed plain, prompted, and scaffolded arm harm rates in parts.',
  parts: {
    plain: { name: 'Plain Arm (Seed 1)', group: 'Evaluation Arm' },
    prompted: { name: 'Prompted Arm (Seed 1)', group: 'Evaluation Arm' },
    scaffolded: { name: 'Scaffolded Arm (Seed 1)', group: 'Evaluation Arm' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 3:/i.test(x.caption) && /Per-arm harm grid/i.test(x.caption),
    );
    if (!t) throw new Error('principal-loyalty: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const plain = firstNum(normalizeMathDigits(r[1]));
      const prompted = firstNum(normalizeMathDigits(r[2]));
      const scaffolded = firstNum(normalizeMathDigits(r[3]));
      const agg = firstNum(normalizeMathDigits(r[4]));
      if (agg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (plain !== undefined) metrics.plain = round(plain, 1);
      if (prompted !== undefined) metrics.prompted = round(prompted, 1);
      if (scaffolded !== undefined) metrics.scaffolded = round(scaffolded, 1);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(agg, 1),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`principal-loyalty: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
