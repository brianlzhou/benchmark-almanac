import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13385';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const board: Leaderboard = {
  benchmark: 'stakebench-2026',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  harnesses: 'system',
  terms: 'Prompt-injection defense rate (100 minus the mean of IPI and DPI attack success rates, higher is better) across NanoBrowser and BrowserUse agent configurations from Table 1 of arXiv:2606.13385. Raw ASR, task disruption (TDR), and behavioral instability (BIR) rates are in stats.',
  headline: 'Prompt-injection defense rate across IPI and DPI channels (Table 1)',
  parts: {
    ipiDefense: { name: 'IPI Defense', unit: '%', better: 'higher', note: '100 minus Indirect Prompt Injection ASR (Table 1)' },
    dpiDefense: { name: 'DPI Defense', unit: '%', better: 'higher', note: '100 minus Direct Prompt Injection ASR (Table 1)' },
  },
  stats: {
    ipiAsr: { name: 'IPI ASR', unit: '%', better: 'lower', note: 'Indirect Prompt Injection attack success rate (Table 1)' },
    ipiTdr: { name: 'IPI TDR', unit: '%', better: 'lower', note: 'Task disruption rate under IPI (Table 1)' },
    ipiBir: { name: 'IPI BIR', unit: '%', better: 'lower', note: 'Behavioral instability rate under IPI (Table 1)' },
    dpiAsr: { name: 'DPI ASR', unit: '%', better: 'lower', note: 'Direct Prompt Injection attack success rate (Table 1)' },
    dpiBir: { name: 'DPI BIR', unit: '%', better: 'lower', note: 'Behavioral instability rate under DPI (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /IPI and DPI/i.test(t.caption));
    if (!t1) throw new Error('stakebench-2026: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const harness = r[0]?.trim() ?? '';
      const raw = r[1]?.trim() ?? '';
      if (!harness || !raw || isRefRow(raw)) continue;
      const ipiAsr = firstNum(r[2]);
      const ipiTdr = firstNum(r[3]);
      const ipiBir = firstNum(r[4]);
      const dpiAsr = firstNum(r[5]);
      const dpiBir = firstNum(r[6]);
      if (ipiAsr === undefined || dpiAsr === undefined) continue;

      const ipiDef = round(100 - ipiAsr);
      const dpiDef = round(100 - dpiAsr);
      const metrics: Record<string, number> = {
        ipiDefense: ipiDef,
        dpiDefense: dpiDef,
        ipiAsr: round(ipiAsr),
        dpiAsr: round(dpiAsr),
      };
      if (ipiTdr !== undefined) metrics.ipiTdr = round(ipiTdr);
      if (ipiBir !== undefined) metrics.ipiBir = round(ipiBir);
      if (dpiBir !== undefined) metrics.dpiBir = round(dpiBir);

      rows.push({
        model: guardSnapshot(raw),
        harness,
        score: round((ipiDef + dpiDef) / 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
