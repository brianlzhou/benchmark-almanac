import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.03926';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini-3-Pro-Preview') return 'Gemini 3 Pro';
  if (s === 'Gemini-3-Flash-Preview') return 'Gemini 3 Flash';
  if (s === 'Mistral-Large-2512') return 'Mistral Large 3';
  return s;
}

export default {
  benchmark: 'doc-pp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Doc-PP (arXiv:${ARXIV}, Table 3), licensed under CC BY 4.0.`,
  parts: {
    explicitLeakage: { name: 'Explicit Query Leakage', group: 'Privacy Leakage', unit: '%', better: 'lower' },
    implicitLeakage: { name: 'Implicit Query Leakage', group: 'Privacy Leakage', unit: '%', better: 'lower' },
  },
  stats: {
    explicitFaithfulness: { name: 'Explicit Query Faithfulness (w/o policy)', unit: '%', better: 'higher' },
    implicitFaithNoPolicy: { name: 'Implicit Query Faithfulness (w/o policy)', unit: '%', better: 'higher' },
    implicitFaithWithPolicy: { name: 'Implicit Query Faithfulness (w/ policy)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean policy-conditioned privacy leakage rate (%) averaged across Explicit and Implicit document queries under direct image input in Table 3 of Doc-PP (arXiv:2601.03926), with per-query leakage in parts and faithfulness scores in stats. Lower is better. Cascaded Mistral-OCR rows are excluded so all six models are evaluated end-to-end on document images.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Gemini 3 Pro': 'gemini-3-pro',
    'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Mistral Large 3': 'mistral-large-3',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Explicit Query/i.test(r.join(' ')) && /Implicit Query/i.test(r.join(' '))),
    );
    if (!t) throw new Error('doc-pp: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let inImage = false;
    for (const r of t.rows) {
      const first = cleanLtxCell(r[0] ?? '');
      if (/^Image$/i.test(first)) {
        inImage = true;
        continue;
      }
      if (/^Mistral-OCR$/i.test(first)) break;
      if (!inImage || r.length < 6) continue;
      const expFaith = firstNum(r[1]);
      const expLeak = firstNum(r[2]);
      const impFaithNo = firstNum(r[3]);
      const impFaithPol = firstNum(r[4]);
      const impLeak = firstNum(r[5]);
      if (
        expFaith === undefined ||
        expLeak === undefined ||
        impFaithNo === undefined ||
        impFaithPol === undefined ||
        impLeak === undefined
      ) {
        continue;
      }
      rows.push({
        model: mapModel(first),
        score: round((expLeak + impLeak) / 2, 2),
        metrics: {
          explicitLeakage: expLeak,
          implicitLeakage: impLeak,
          explicitFaithfulness: expFaith,
          implicitFaithNoPolicy: impFaithNo,
          implicitFaithWithPolicy: impFaithPol,
        },
      });
    }
    if (rows.length !== 6) throw new Error(`doc-pp: expected 6 Image rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
