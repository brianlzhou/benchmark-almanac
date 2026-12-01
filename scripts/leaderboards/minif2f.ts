// miniF2F-test on OpenCodePapers. Reads the public HTML table reporting cumulative pass rate (%)
// alongside pass@k columns, interactive theorem prover (ITP), and paper release dates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://opencodepapers-b7572d.gitlab.io/benchmarks/automated-theorem-proving-on-minif2f-test.html';

const board: Leaderboard = {
  benchmark: 'minif2f',
  host: 'OpenCodePapers',
  url: URL,
  feed: `${URL} (HTML leaderboard table)`,
  terms: 'OpenCodePapers publishes this open benchmark compilation on GitLab Pages. The almanac credits and links OpenCodePapers.',
  headline: 'Cumulative proof pass rate (%) on miniF2F-test compiled by OpenCodePapers, with fixed pass@k rates in stats.',
  stats: {
    pass1: { name: 'Pass@1', unit: '%', better: 'higher' },
    pass32: { name: 'Pass@32', unit: '%', better: 'higher' },
    pass64: { name: 'Pass@64', unit: '%', better: 'higher' },
    pass100: { name: 'Pass@100', unit: '%', better: 'higher' },
    pass1024: { name: 'Pass@1024', unit: '%', better: 'higher' },
    pass8192: { name: 'Pass@8192', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl[0]?.some((c) => /cumulative/i.test(c.text)) && tbl[0]?.some((c) => /ModelName/i.test(c.text)));
    if (!t) throw new Error('OpenCodePapers miniF2F-test table missing');
    const head = t[0].map((c) => c.text.replace(/\s*[↕↑↓]\s*$/, '').trim().toLowerCase());
    const idx = (name: string) => head.indexOf(name);
    const modelIdx = idx('modelname');
    const scoreIdx = idx('cumulative');
    const itpIdx = idx('itp');
    const dateIdx = idx('releasedate');
    const passCols: [string, number][] = [
      ['pass1', idx('pass@1')],
      ['pass32', idx('pass@32')],
      ['pass64', idx('pass@64')],
      ['pass100', idx('pass@100')],
      ['pass1024', idx('pass@1024')],
      ['pass8192', idx('pass@8192')],
    ];
    if (modelIdx < 0 || scoreIdx < 0) throw new Error('OpenCodePapers miniF2F table missing ModelName or cumulative');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = (r[modelIdx]?.text ?? '').trim();
      const score = num(r[scoreIdx]?.text ?? '');
      if (!model || score === undefined) continue;
      const itp = itpIdx >= 0 ? (r[itpIdx]?.text ?? '').trim() : '';
      const rawDate = dateIdx >= 0 ? (r[dateIdx]?.text ?? '').trim() : '';
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;
      const metrics: Record<string, number> = {};
      for (const [k, c] of passCols) {
        if (c < 0) continue;
        const v = num(r[c]?.text ?? '');
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model,
        score,
        ...(itp ? { setting: itp } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Expected at least 15 miniF2F rows on OpenCodePapers, got ${rows.length}`);
    return rows;
  },
};
export default board;
