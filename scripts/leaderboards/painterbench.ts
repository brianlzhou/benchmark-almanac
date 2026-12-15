import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Mistral Large 3 675B Instruct': 'Mistral Large 3',
};

const board: Leaderboard = {
  benchmark: 'painterbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.34195',
  feed: 'https://arxiv.org/html/2609.34195',
  terms: 'Table 2 from the PainterBench paper (arXiv:2609.34195, CC BY 4.0).',
  headline: 'Rated creativity score (0 to 1, scaled to percentage) on iterative multi-turn canvas drawing.',
  stats: {
    completionSeconds: { name: 'Mean time to completion', unit: 'seconds' },
    meanCompletionTokens: { name: 'Mean completion tokens', unit: 'tokens' },
    runsPerStimulus: { name: 'Runs per stimulus', unit: 'count', note: 'The primary study repeats each of 30 stimuli five times per model.' },
    recognizability: { name: 'Rated Recognizability', unit: '%' },
    creativityPctile: { name: 'Creativity Human Percentile', unit: '%' },
    vidraAdapted: { name: 'ViDrA-Adapted Score', unit: '%' },
    finishRate: { name: 'Finish Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.34195');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Primary evaluation results/i.test(t.caption));
    if (!tbl) throw new Error('PainterBench Table 2 not found');
    const hdr = tbl.rows[0] ?? [];
    const findRow = (re: RegExp) => tbl.rows.find((r) => re.test(r[0] ?? ''));
    const creatRow = findRow(/^Rated creativity/i);
    const pctRow = findRow(/^Percentile of human sample/i);
    const recogRow = findRow(/^Rated recognizability/i);
    const vidraRow = findRow(/^ViDrA-adapted score/i);
    const completionRow = findRow(/^Mean completion tokens$/i);
    const timeRow = findRow(/^Mean time to completion \(s\)$/i);
    // The baseline cell identifies the primary study. The Trials column is for sensitivity runs.
    const baseline = tables.find((t) => /^Table 3: Sensitivity manipulations/.test(t.caption) && t.rows[0]?.[2] === 'Baseline')
      ?.rows.find((r) => r[0] === 'Interface')?.[2]?.match(/^tool calls \(primary study, (\d+)\)$/);
    const repeats = /five runs per stimulus/i.test(html) ? 5 : undefined;
    const finRow = findRow(/^Finish rate/i);
    if (!creatRow) throw new Error('PainterBench Rated creativity row not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < hdr.length; i++) {
      const name = hdr[i]?.trim() ?? '';
      if (!name || /human/i.test(name)) continue;
      const creat = firstNum(creatRow[i]);
      if (creat === undefined) continue;
      const recog = firstNum(recogRow?.[i]);
      const pct = firstNum(pctRow?.[i]);
      const vidra = firstNum(vidraRow?.[i]);
      const fin = firstNum(finRow?.[i]);
      const meanCompletionTokens = firstNum(completionRow?.[i]);
      const completionSeconds = firstNum(timeRow?.[i]);
      rows.push({
        ...(baseline ? { trials: Number(baseline[1]) } : {}),
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: round(creat * 100, 1),
        metrics: {
          ...(meanCompletionTokens !== undefined ? { meanCompletionTokens } : {}),
          ...(completionSeconds !== undefined ? { completionSeconds } : {}),
          ...(repeats !== undefined ? { runsPerStimulus: repeats } : {}),
          ...(recog !== undefined ? { recognizability: round(recog * 100, 1) } : {}),
          ...(pct !== undefined ? { creativityPctile: pct } : {}),
          ...(vidra !== undefined ? { vidraAdapted: round(vidra * 100, 1) } : {}),
          ...(fin !== undefined ? { finishRate: fin } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
