import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCellKeepMarks, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09608';

function extractSpans(html: string, cls: string): string[] {
  const out: string[] = [];
  const re = new RegExp(`<span\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>`, 'gi');
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let depth = 1;
    const start = m.index + m[0].length;
    const tagRe = /<\/?span\b[^>]*>/gi;
    tagRe.lastIndex = start;
    let tm: RegExpExecArray | null;
    while ((tm = tagRe.exec(html))) {
      if (tm[0].startsWith('</')) depth--;
      else depth++;
      if (depth === 0) {
        out.push(html.slice(start, tm.index));
        re.lastIndex = tm.index + tm[0].length;
        break;
      }
    }
  }
  return out;
}

const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-VL-7B-Instruct': 'Qwen2.5-VL-7B-Instruct',
  'Livecc-7B-Instruct': 'LiveCC-7B-Instruct',
};

export default {
  benchmark: 'inf-streams-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StreamingVLM / Inf-Streams-Eval (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline: 'Pairwise captioning win rate (%) against GPT-4o (100s chunking) on Inf-Streams-Eval from Table 1, with win rates against LiveCC-7B in stats.',
  stats: {
    winVsLiveccChunk: { name: 'Win Rate vs. LiveCC-7B (100s chunk)', unit: '%', better: 'higher' },
    winVsLiveccInf: { name: 'Win Rate vs. LiveCC-7B (infinite)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    // Table 1's ltx_tabular follows its <figure id="S3.T1"> caption inside <figure id="S3.F6">.
    const capIdx = html.indexOf('id="S3.T1"');
    if (capIdx < 0) throw new Error('inf-streams-eval: Table 1 anchor S3.T1 not found');
    const slice = html.slice(capIdx, capIdx + 18000);
    const tabM = slice.match(/<span\b[^>]*class="[^"]*\bltx_tabular\b[^"]*"[^>]*>/i);
    if (!tabM || tabM.index === undefined) throw new Error('inf-streams-eval: Table 1 tabular block not found');

    const tabularList = extractSpans(slice.slice(tabM.index), 'ltx_tabular');
    if (!tabularList.length) throw new Error('inf-streams-eval: failed to extract Table 1 span tabular');
    const trs = extractSpans(tabularList[0], 'ltx_tr');

    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(2)) {
      const rawCells = extractSpans(tr, 'ltx_td');
      if (rawCells.length < 4) continue;
      const rawNameHtml = rawCells[0];
      const hasInf = /∞|\\infty/i.test(rawNameHtml);
      const hasDag = /†|\\dagger/i.test(rawNameHtml);
      const cleaned = cleanLtxCellKeepMarks(rawNameHtml)
        .replace(/[†∞]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!cleaned) continue;

      const winGpt4o = firstNum(cleanLtxCellKeepMarks(rawCells[1]));
      if (winGpt4o === undefined) continue;
      const winLiveChunk = firstNum(cleanLtxCellKeepMarks(rawCells[2]));
      const winLiveInf = firstNum(cleanLtxCellKeepMarks(rawCells[3]));

      const metrics: Record<string, number> = {};
      if (winLiveChunk !== undefined) metrics.winVsLiveccChunk = round(winLiveChunk, 2);
      if (winLiveInf !== undefined) metrics.winVsLiveccInf = round(winLiveInf, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[cleaned] ?? cleaned),
        setting: hasInf ? 'infinite' : hasDag ? '100s chunk' : undefined,
        score: round(winGpt4o, 2),
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`inf-streams-eval: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
