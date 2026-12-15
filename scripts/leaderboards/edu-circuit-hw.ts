import {
  cleanLtxCell,
  firstNum,
  guardSnapshot,
  fetchArxivHtml,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2602.00095';

// Section 4.1 specifies Gemini-3-Preview as Gemini-3-Pro-Preview.
function mapRecognizer(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini-3-Preview') return 'Gemini 3 Pro';
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'GPT-5.1') return 'GPT-5.1';
  if (s === 'Qwen3-VL-Plus') return 'Qwen3-VL-Plus';
  if (s === 'Claude-4.5-Sonnet') return 'Claude Sonnet 4.5';
  if (s === 'Qwen3-VL-8B-Thinking') return 'Qwen3-VL-8B-Thinking';
  return s;
}

export default {
  benchmark: 'edu-circuit-hw',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Edu-Circuit-HW (arXiv:${ARXIV}, Table 5), licensed under CC BY 4.0.`,
  parts: {
    binaryAcc: { name: 'Binary Agreement Accuracy', group: 'Grading Performance', unit: '%', better: 'higher' },
    typeAcc: { name: 'Error-Type Agreement Accuracy', group: 'Grading Performance', unit: '%', better: 'higher' },
  },
  stats: {
    ser: { name: 'Sample Error Rate (SER)', unit: '%', better: 'lower' },
    aec: { name: 'Average Error Count (AEC)', unit: 'score', better: 'lower' },
    eir: { name: 'Error Impact Rate (EIR)', unit: '%', better: 'lower' },
  },
  headline:
    'End-to-end point-level grading agreement accuracy (%) on handwritten undergraduate circuit homework in Table 5 of arXiv:2602.00095 using GPT-5.1 as grader paired with each MLLM visual recognizer, with Binary and Error-Type agreement in parts and SER, AEC, and EIR in stats. Higher is better. Human Graduate and Human Expert recognizer rows are excluded, cascaded recognizer+grader pairs are recorded as model blends, and undated Gemini 2.5 Pro is guarded.',
  aliases: {
    'Gemini 3 Pro': 'gemini-3-pro',
    'GPT-5.1': 'gpt-5-1',
    'Qwen3-VL-Plus': 'qwen3-vl-plus',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Qwen3-VL-8B-Thinking': 'qwen3-vl-8b-thinking',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find((tbl) => tbl.rows.some((r) => /Visual Recognizer/i.test(r.join(' '))));
    if (!t) throw new Error('edu-circuit-hw: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 8) continue;
      const grader = cleanLtxCell(r[0]);
      const rawRec = cleanLtxCell(r[1]);
      if (!grader || /Graduate/i.test(grader) || /Human/i.test(rawRec)) continue;
      const ser = firstNum(r[2]);
      const aec = firstNum(r[3]);
      const binaryAcc = firstNum(r[4]);
      const typeAcc = firstNum(r[5]);
      const pointAcc = firstNum(r[6]);
      const eir = firstNum(r[7]);
      if (
        ser === undefined ||
        aec === undefined ||
        binaryAcc === undefined ||
        typeAcc === undefined ||
        pointAcc === undefined ||
        eir === undefined
      ) {
        continue;
      }
      const rec = mapRecognizer(rawRec);
      const isSingle = rec === 'GPT-5.1';
      rows.push({
        model: isSingle ? 'GPT-5.1' : `${rec} + GPT-5.1`,
        ...(isSingle ? {} : { models: [rec, 'GPT-5.1'] }),
        score: pointAcc,
        metrics: { binaryAcc, typeAcc, ser, aec, eir },
      });
    }
    if (rows.length !== 6) throw new Error(`edu-circuit-hw: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
