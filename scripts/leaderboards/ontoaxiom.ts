import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseAllHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.05594';

const EXACT_MODEL_MAP: Record<string, string> = {
  'Qwen2.5-Coder': 'Qwen2.5-Coder-14B-Instruct',
  'Qwen3': 'Qwen3-30B-A3B',
  'Llama 3.3': 'Llama-3.3-70B-Instruct',
  'Mistral 3.1 Small': 'Mistral Small 3.1',
  'DeepSeek R1': 'DeepSeek-R1-Distill-Qwen-32B',
  'GPT-4o': 'GPT-4o-2024-08-06',
  'GPT-4o-mini': 'GPT-4o-mini-2024-07-18',
  'GPT-4.1': 'gpt-4.1-2025-04-14',
  'GPT-4.1-mini': 'gpt-4.1-mini-2025-04-14',
  'o1': 'o1-2024-12-17',
  'o1-mini': 'o1-mini-2024-09-12',
  'o4-mini': 'o4-mini-2025-04-16',
};

export default {
  benchmark: 'ontoaxiom',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OntoAxiom (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 4 and 9.`,
  headline: 'OntoAxiom mean F1 score (0 to 1 scale) across all nine ontologies, five axiom types, and prompting settings from Table 9, with mean precision and recall in stats and exact model checkpoints from Table 4.',
  stats: {
    estimatedParams: { name: 'Approximate parameter count', unit: 'billions', note: 'Table 4 marks closed-model counts as approximate. Trillions are converted to billions.' },
    precision: { name: 'Mean Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Mean Recall', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t9 = tables.find(
      (x) =>
        x.rows.length >= 12 &&
        (x.rows[0]?.[0] ?? '').trim() === 'Model' &&
        (x.rows[0]?.[3] ?? '').trim() === 'F1' &&
        x.rows.some((r) => /^Qwen2\.5-Coder$/i.test((r[0] ?? '').trim())),
    );
    if (!t9) throw new Error('ontoaxiom: Table 9 not found');

    const specs = tables.find(t => t.rows[0]?.join('|') === 'Model Name|Family|Params|Specialisation|Open|Exact Model');
    if (!specs) throw new Error('OntoAxiom Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t9.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const prec = firstNum(r[1]), rec = firstNum(r[2]), f1 = firstNum(r[3]);
      if (f1 === undefined) continue;
      const metrics: Record<string, number> = {};
      if (prec !== undefined) metrics.precision = round(prec, 3);
      if (rec !== undefined) metrics.recall = round(rec, 3);
      const spec = specs.rows.find(row => row[0] === raw);
      const size = spec?.[2].match(/^(∼ )?(\d+(?:\.\d+)?)([BT])$/);
      if (!spec || !size || !['Open', 'Closed'].includes(spec[4])) throw new Error('Missing OntoAxiom specification for ' + raw);
      const billions = Number(size[2]) * (size[3] === 'T' ? 1000 : 1);
      if (size[1]) metrics.estimatedParams = billions;
      rows.push({
        open: spec[4] === 'Open',
        ...(!size[1] ? { params: billions } : {}),
        model: guardSnapshot(EXACT_MODEL_MAP[raw] ?? raw),
        score: round(f1, 3),
        metrics,
      });
    }
    if (rows.length !== 12) throw new Error(`ontoaxiom: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
