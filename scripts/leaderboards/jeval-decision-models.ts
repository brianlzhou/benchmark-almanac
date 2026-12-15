import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'jeval-decision-models',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.03935',
  feed: 'https://arxiv.org/html/2610.03935',
  terms: 'Table 1 from the JEval paper (arXiv:2610.03935, CC BY 4.0).',
  headline: 'Accuracy on 10,938 discrete choice and numerical decision questions across decision models and generative LLMs.',
  stats: {
    ece: { name: 'Expected Calibration Error', unit: 'score', better: 'lower' },
    brier: { name: 'Raw Brier Score', unit: 'brier', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.03935');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /10,938/i.test(t.caption));
    if (!tbl) throw new Error('JEval Table 1 not found');
    const rows: LeaderboardRow[] = [];
    let group = '';
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw) continue;
      if (/^General\s+Decision/i.test(raw)) { group = 'Decision model'; continue; }
      if (/^Non-thinking/i.test(raw)) { group = 'Non-thinking'; continue; }
      if (/^Thinking\s+generative/i.test(raw)) { group = 'Thinking'; continue; }
      if (/^Model$/i.test(raw) || isRefRow(raw)) continue;
      const acc = firstNum(r[1]);
      const ece = firstNum(r[2]);
      const brier = firstNum(r[3]);
      if (acc === undefined) continue;
      let name = raw.replace(/\s*\(ours\)\s*$/i, '').trim();
      let setting: string | undefined;
      const effortM = name.match(/^(.*?)\s+(default think effort|xhigh|high|medium|low)$/i);
      if (effortM) {
        name = effortM[1].trim();
        setting = 'Thinking (' + effortM[2].trim() + ')';
      } else if (group === 'Non-thinking') {
        setting = 'Non-thinking';
      }
      rows.push({
        model: guardSnapshot(name),
        ...(setting ? { setting } : {}),
        score: acc,
        metrics: {
          ...(ece !== undefined ? { ece } : {}),
          ...(brier !== undefined ? { brier } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
