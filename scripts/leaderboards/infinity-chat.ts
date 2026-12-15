import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.22954';

function parseCalibrationTable(rows: string[][]): Map<string, { full: number; setting?: string }> {
  const out = new Map<string, { full: number; setting?: string }>();
  let mode = 'perplexity';
  for (const r of rows.slice(2)) {
    const c0 = (r[0] ?? '').trim();
    if (!c0 || /^N$/i.test(r[1] ?? '')) continue;
    let rawModel: string;
    let fullCell: string | undefined;
    if (/^Language Models/i.test(c0)) {
      mode = 'perplexity';
      rawModel = (r[1] ?? '').trim();
      fullCell = r[2];
    } else if (/^Reward Models/i.test(c0)) {
      mode = 'reward model';
      rawModel = (r[1] ?? '').trim();
      fullCell = r[2];
    } else if (/^LM Judges/i.test(c0)) {
      mode = 'LM judge';
      rawModel = (r[1] ?? '').trim();
      fullCell = r[2];
    } else {
      rawModel = c0;
      fullCell = r[1];
    }
    const val = firstNum(fullCell);
    if (!rawModel || val === undefined) continue;
    let modelName = rawModel;
    let setting: string | undefined = mode === 'perplexity' ? undefined : mode;
    const jm = rawModel.match(/^(.+?)\s*\((HHH|Overall)\)$/i);
    if (jm) {
      modelName = jm[1].trim();
      setting = `${jm[2]} judge`;
    }
    // Strip HF org prefix after checking exact HF IDs
    const stripped = modelName.replace(/^[A-Za-z0-9_.-]+\//, '');
    const key = `${stripped}\u0000${setting ?? ''}`;
    out.set(key, { full: round(val, 3), setting });
  }
  return out;
}

export default {
  benchmark: 'infinity-chat',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Infinity-Chat (arXiv:${ARXIV}) HTML Tables 23 and 25, licensed under CC BY 4.0.`,
  headline: 'Mean Spearman rank correlation with human annotations across full-set absolute ratings (Table 23) and pairwise preferences (Table 25) on Infinity-Chat, with absolute and pairwise correlations in parts.',
  parts: {
    absoluteRating: { name: 'Absolute Rating Calibration (Full)', group: 'Task' },
    pairwisePreference: { name: 'Pairwise Preference Calibration (Full)', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t23 = tables.find((x) => /Table 23:/i.test(x.caption) && /Absolute rating/i.test(x.caption));
    const t25 = tables.find((x) => /Table 25:/i.test(x.caption) && /Pairwise preference/i.test(x.caption));
    if (!t23 || !t25) throw new Error('infinity-chat: Table 23 or Table 25 not found');

    const absMap = parseCalibrationTable(t23.rows);
    const pairMap = parseCalibrationTable(t25.rows);

    const rows: LeaderboardRow[] = [];
    for (const [k, a] of absMap) {
      const p = pairMap.get(k);
      if (!p) continue;
      const [rawModel] = k.split('\u0000');
      rows.push({
        model: guardSnapshot(rawModel),
        ...(a.setting ? { setting: a.setting } : {}),
        score: round((a.full + p.full) / 2, 4),
        metrics: {
          absoluteRating: a.full,
          pairwisePreference: p.full,
        },
      });
    }
    if (rows.length < 50) throw new Error(`infinity-chat: expected >=50 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
