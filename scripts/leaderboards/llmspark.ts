import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.16610';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^GPT-4$/i.test(s)) return guardSnapshot('GPT-4');
  if (/^GPT-3\.5-Turbo$/i.test(s)) return guardSnapshot('GPT-3.5-Turbo');
  return s;
}

export default {
  benchmark: 'llmspark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LLMSpark (arXiv:${ARXIV}, Table 1), arXiv.org perpetual non-exclusive license.`,
  parts: {
    pdMulti: { name: 'Prisoner Dilemma (Multi)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    pdSingle: { name: 'Prisoner Dilemma (Single)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    trustMulti: { name: 'Trust Game (Multi)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    trustSingle: { name: 'Trust Game (Single)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    nim: { name: 'Nim', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    dictatorMulti: { name: 'Dictator Game (Multi)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
    dictatorSingle: { name: 'Dictator Game (Single)', group: 'Strategy Games', unit: 'elo', better: 'higher' },
  },
  stats: {
    whoIsSpy: { name: 'Who Is Spy Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Elo rating across all seven strategy games with complete evaluation (Prisoner Dilemma Multi/Single, Trust Multi/Single, Nim, Dictator Multi/Single) from Table 1 of LLMSpark (arXiv:2509.16610), with per-game Elo in parts and optional Who Is Spy scores in stats. Qwen-14B-Chat is excluded because it lacks all seven Elo games. Undated GPT-4 and GPT-3.5-Turbo are guarded.',
  aliases: {
    'Baichuan-7B': 'baichuan1-7b',
    'ChatGLM-6B': 'chatglm-6b',
    'ChatGLM2-6B': 'chatglm2-6b',
    'Dolly-v2-12B': 'dolly-2-0-12b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && /Strategy Games/i.test(tbl.caption),
    );
    if (!t) throw new Error('llmspark: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 9) continue;
      const raw = cleanLtxCell(r[0]);
      const elos = r.slice(2, 9).map(firstNum);
      if (!raw || elos.some((x) => x === undefined)) continue;
      const v = elos as number[];
      const spy = firstNum(r[1]);
      const metrics: Record<string, number> = {
        pdMulti: v[0],
        pdSingle: v[1],
        trustMulti: v[2],
        trustSingle: v[3],
        nim: v[4],
        dictatorMulti: v[5],
        dictatorSingle: v[6],
      };
      if (spy !== undefined) metrics.whoIsSpy = spy;
      rows.push({
        model: mapModel(raw),
        score: round(v.reduce((a, b) => a + b, 0) / v.length, 2),
        metrics,
      });
    }
    if (rows.length !== 14) throw new Error(`llmspark: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
