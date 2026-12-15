import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.16590';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Gemini2\.5-flash$/i.test(s)) return guardSnapshot('Gemini 2.5 Flash');
  if (/^GPT-4o$/i.test(s)) return guardSnapshot('GPT-4o');
  return s;
}

export default {
  benchmark: 'd-gara',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from D-GARA (arXiv:${ARXIV}, Table 1), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    srNoInt: { name: 'Success Rate (No Interruption)', group: 'Task Completion', unit: '%', better: 'higher' },
    rsr: { name: 'Recovery Success Rate (RSR)', group: 'Interruption Recovery', unit: '%', better: 'higher' },
  },
  headline:
    'Task Success Rate under dynamic interruptions (SR WithInt, %) across all 152 mobile GUI tasks in Table 1 of D-GARA (arXiv:2511.16590), with unperturbed Success Rate (SR NoInt) and Recovery Success Rate (RSR) in parts. Higher is better. Undated Gemini 2.5 Flash and GPT-4o are guarded.',
  aliases: {
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /SR \(NoInt\)/i.test(r.join(' ')) && /SR \(WithInt\)/i.test(r.join(' '))),
    );
    if (!t) throw new Error('d-gara: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 4) continue;
      const raw = cleanLtxCell(r[0]);
      const noInt = firstNum(r[1]);
      const withInt = firstNum(r[2]);
      const rsr = firstNum(r[3]);
      if (!raw || noInt === undefined || withInt === undefined || rsr === undefined) continue;
      rows.push({
        model: mapModel(raw),
        score: withInt,
        metrics: { srNoInt: noInt, rsr },
      });
    }
    if (rows.length !== 5) throw new Error(`d-gara: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
