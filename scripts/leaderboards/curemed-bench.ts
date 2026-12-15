import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.13262';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'LLaMA-3.2-3B': 'llama-3-2-3b',
  'Qwen2.5-Instruct-1.5B': 'qwen2-5-1-5b',
  'Qwen2.5-Instruct-3B': 'qwen2-5-3b',
  'Gemma-7B': 'gemma-7b',
  'Qwen2.5-Instruct-7B': 'qwen2-5-7b',
  'LLaMA-3.1-Instruct-8B': 'llama-3-1-8b',
  'Ministral-8B': 'ministral-8b',
  'LLaMA-3-8B': 'llama-3-8b',
  'Gemma-9B': 'gemma-2-9b',
  'Qwen2.5-Instruct-14B': 'qwen2-5-14b',
  'Qwen2.5-Instruct-32B': 'qwen2-5-32b',
  'Qwen2.5-Instruct-72B': 'qwen2-5-72b',
  'LLaMA-3.1-70B': 'llama-3-1-70b-instruct',
  'LLaMA-3.3-Instruct-70B': 'llama-3-3-70b-instruct',
  'GPT-5-nano': 'gpt-5-nano',
  'GPT-5-mini': 'gpt-5-mini',
  'Claude 3 Haiku': 'claude-3-haiku',
  'DeepSeek-Qwen 7B': 'deepseek-r1-distill-qwen-7b',
  'DeepSeek-Qwen 14B': 'deepseek-r1-distill-qwen-14b',
  'DeepSeek-Qwen 32B': 'deepseek-r1-distill-qwen-32b',
  'Qwen3-8B': 'qwen3-8b',
  'Qwen3-14B': 'qwen3-14b',
  'Qwen3-32B': 'qwen3-32b',
};

function cleanName(raw: string): string {
  return raw.replace(/Cure-Med\s+-/gi, 'Cure-Med-').replace(/\s+/g, ' ').trim();
}

export default {
  benchmark: 'curemed-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from CureMed-Bench (arXiv:2601.13262, Tables 2, 3, 8, and 13), licensed under CC BY 4.0.',
  stats: {
    consistency: {
      name: 'Language Consistency',
      unit: '%',
      better: 'higher',
      note: 'Target-language adherence rate averaged across 13 languages.',
    },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const tbl2 = tables.find(
      (t) =>
        /Table 2:/i.test(t.caption) &&
        t.rows.some((r) => /Qwen2\.5-Instruct-72B/i.test(r[0] ?? '')),
    );
    const tbl8 = tables.find(
      (t) =>
        /Table 8:/i.test(t.caption) &&
        t.rows.some((r) => /Claude 3 Haiku/i.test(r[0] ?? '')),
    );
    const tbl13 = tables.find(
      (t) =>
        /Table 13:/i.test(t.caption) &&
        t.rows.some((r) => /DeepSeek-Qwen 32B/i.test(r[0] ?? '')),
    );
    if (!tbl2) throw new Error('curemed-bench: Table 2 not found');

    // Table 3 names the sizes of the Qwen2.5 base and final models. Match the
    // exact Table 2 name and logic mean, never an intermediate training variant.
    const sizes = new Map<string, { params: number; mean: number }>();
    const table3 = tables.find((t) => /^Table 3: Ablation study/.test(t.caption));
    if (!table3 || table3.rows[0][0] !== 'Model size' || table3.rows[0][1] !== 'Base' || table3.rows[0][5] !== 'Cure-Med (w/ RL)')
      throw new Error('CureMed-Bench Table 3 model-size columns missing');
    const logic = table3.rows.findIndex((r) => r[0].startsWith('Qwen2.5-Instruct - Logic accuracy'));
    if (logic < 0) throw new Error('CureMed-Bench Table 3 logic section missing');
    for (const r of table3.rows.slice(logic + 1)) {
      const size = r[0].match(/^(\d+(?:\.\d+)?)B$/);
      if (!size) continue;
      for (const [prefix, column] of [['Qwen2.5-Instruct-', 1], ['Cure-Med-Qwen2.5-', 5]] as const) {
        const mean = firstNum(r[column]);
        if (mean === undefined || sizes.has(prefix + r[0])) throw new Error('Unexpected CureMed-Bench Table 3 logic row');
        sizes.set(prefix + r[0], { params: Number(size[1]), mean });
      }
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();

    const ingest = (tbl: (typeof tables)[number] | undefined, skipCureMed: boolean) => {
      if (!tbl) return;
      for (const r of tbl.rows) {
        const raw = cleanName(r[0] ?? '');
        if (
          !raw ||
          isRefRow(raw) ||
          /^(Small Models|Medium Models|Large Models|CURE-MED)$/i.test(raw)
        ) {
          continue;
        }
        if (skipCureMed && /^CURE-MED-/i.test(raw)) continue;
        const consistency = firstNum(r[1]);
        const accuracy = firstNum(r[2]);
        if (consistency === undefined || accuracy === undefined) continue;
        const model =
          /^Qwen3-4B$/i.test(raw)
            ? 'Qwen3-4B (variant unspecified)'
            : KNOWN[raw]
              ? raw
              : guardSnapshot(raw);
        if (seen.has(model.toLowerCase())) continue;
        seen.add(model.toLowerCase());
        const size = tbl === tbl2 ? sizes.get(model) : undefined;
        if (size && size.mean !== accuracy) throw new Error('CureMed-Bench Table 2/3 discrepancy for ' + model);
        rows.push({
          model,
          score: accuracy,
          ...(size ? { params: size.params } : {}),
          metrics: { consistency },
        });
      }
    };

    ingest(tbl2, false);
    ingest(tbl8, false);
    ingest(tbl13, true);

    if (rows.length < 40) {
      throw new Error(`curemed-bench: expected >=40 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
