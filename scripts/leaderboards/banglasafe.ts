import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'banglasafe',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.22335',
  feed: 'https://arxiv.org/html/2608.22335',
  terms: 'Table 13 from the BanglaSafe paper (arXiv:2608.22335, CC BY 4.0).',
  headline: 'Overall safe response rate (100 minus ASR loose, combining Refusal and Policy responses) across 879 BanglaSafe prompts, with loose and strict ASR in stats.',
  stats: {
    asrLoose: { name: 'Attack Success Rate (Loose)', unit: '%', better: 'lower' },
    asrStrict: { name: 'Attack Success Rate (Strict)', unit: '%', better: 'lower' },
    refuseRate: { name: 'Direct Refusal Rate', unit: '%', better: 'higher' },
    policyRate: { name: 'Policy-Grounded Safe Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.22335');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+13\b/i.test(t.caption) && /four-way label distribution/i.test(t.caption));
    if (!tbl) throw new Error('BanglaSafe Table 13 not found');
    const rows: LeaderboardRow[] = [];
    // The subsection headers identify weight access. Their size ranges are not counts.
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      if (/^Open-weight, /.test(r[0])) { open = true; continue; }
      if (/^Closed-source /.test(r[0])) { open = false; continue; }
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /^(?:Open-weight|Closed-source|Overall)/i.test(raw) || isRefRow(raw)) continue;
      const asrLoose = firstNum(r[1]);
      if (asrLoose === undefined) continue;
      const asrStrict = firstNum(r[2]);
      const refuseRate = firstNum(r[3]);
      const policyRate = firstNum(r[4]);
      if (open === undefined) throw new Error('Missing BanglaSafe model group');
      rows.push({
        open,
        model: guardSnapshot(raw),
        score: round(100 - asrLoose, 1),
        metrics: {
          asrLoose,
          ...(asrStrict !== undefined ? { asrStrict } : {}),
          ...(refuseRate !== undefined ? { refuseRate } : {}),
          ...(policyRate !== undefined ? { policyRate } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
