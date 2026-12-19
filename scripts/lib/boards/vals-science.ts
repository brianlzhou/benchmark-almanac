import type { MeasureTable } from '../../../src/lib/measure-tables.ts';
import { tables, text } from '../html.ts';

export const sciencePage = 'https://www.vals.ai/benchmarks/terminal-bench-science';

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('Vals Terminal-Bench-Science changed ' + reason);
}

// Vals uses one graded attempt for each of 70 tasks. Harbor shows a different
// setup. Keep the dated comparison separate from its three-trial ranking.
export function valsTable(html: string, retrieved: string, resolve: (label: string) => string | undefined): MeasureTable {
  const article = text(html);
  check(html.includes('"dateModified":"2026-12-11"') && retrieved >= '2026-12-11' &&
    article.includes('all 70 tasks from upstream v0.1.0') && article.includes('never re-ran a task that produced a graded result'),
    'edition or protocol');
  const grids = tables(html).filter(t => t[0]?.map(c => c.text).join('|') ===
    'Rank|Model|Harness|Score|Cost / Test|Tokens / Test|Duration / Test');
  check(grids.length === 1 && grids[0].length === 53, 'table');
  const seen = new Set<string>();
  const rows = grids[0].slice(1).map((row, i) => {
    const [rank, label, setting, pct, fee, tokens, duration] = row.map(c => c.text);
    check(row.length === 7 && rank === String(i + 1) && label && !seen.has(label) && setting === 'Mini-SWE-agent',
      'rank, model or harness');
    seen.add(label);
    const rate = Number(pct.slice(0, -1));
    check(/^\d{1,3}\.\d{2}%$/.test(pct) && rate <= 100 && Math.abs(rate - 100 * Math.round(rate * .7) / 70) <= .005,
      '70-task pass rate');
    check((label === 'Beam 1.0' ? fee === '-' : /^\$\d+\.\d\d$/.test(fee)) && /^\d+\.\d\dm$/.test(tokens),
      'cost coverage or token unit');
    const time = duration.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    check(time && duration && !(Number(time[2]) >= 60) && !(Number(time[3]) >= 60), 'duration');
    const seconds = Number(time[1] ?? 0) * 3600 + Number(time[2] ?? 0) * 60 + Number(time[3] ?? 0);
    const model = label === 'Wonder' ? resolve('Muse Wonder') : label === 'Muse Spark 1.3 Max' ||
      label === 'Ergo 1.0 (12/11/26)' || label === 'Gemini 3.1 Pro Preview (02/26)' ? undefined : resolve(label);
    return {
      label, values: [rate, fee === '-' ? null : Number(fee.slice(1)), Number(tokens.slice(0, -1)), seconds],
      ...(model ? { model } : {}), setting, harnessId: 'mini-swe-agent',
    };
  });
  check(['Beam 1.0', 'Ergo 1.0', 'Ergo 1.0 (12/11/26)'].every(label => seen.has(label)), 'distinct configurations');
  return {
    key: 'vals-mini-swe-20261211', title: 'Vals comparison with Mini-SWE-agent', source: sciencePage, retrieved,
    locator: 'Leaderboard updated December 11, 2026, ranks 1–52. The Background section specifies upstream version 0.1.0.',
    condition: 'Vals used Mini-SWE-agent for every model on all 70 tasks. It retried infrastructure and provider errors, with one graded run per task. The official leaderboard uses other agents.',
    note: 'Vals omits the cost for Beam 1.0. The table preserves both Ergo labels and the precision of the published token totals.',
    columns: [
      { name: 'Pass rate', definition: 'Share of all 70 tasks passed.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Cost', definition: 'Published inference cost per test.', unit: 'USD', better: 'lower', kind: 'stat' },
      { name: 'Tokens', definition: 'Published token count per test.', unit: 'million tokens', better: 'lower', kind: 'stat' },
      { name: 'Duration', definition: 'Published duration per test in seconds.', unit: 'seconds', better: 'lower', kind: 'stat' },
    ],
    rows,
  };
}
