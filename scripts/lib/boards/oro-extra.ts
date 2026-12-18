import type { MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

export const oroPage = 'https://oroagents.com/benchmarks/smb-bench';
export const oroReport = 'https://huggingface.co/spaces/oro-agents/smb-bench/raw/main/data/report.json';
type Record = { name: string; runs: number; profitUsd: { all: number }; costPerRunUsd: number };

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('SMB Bench ORO chart changed ' + reason);
}

// The report chart shows nine systems. The separate all-models chart shows
// twenty. Require all eighteen shared points to agree within dollar rounding.
export function oroTable(html: string, json: string, retrieved: string,
  resolve: (name: string) => string | undefined): MeasureTable {
  check(html.includes('"dateModified":"2026-12-17"') && html.includes('All models (20)') &&
    retrieved >= '2026-12-17', 'edition or model count');
  const charts = html.split('Mean profit ($)').map(part =>
    [...part.matchAll(/aria-label="([^"]+), Profit ([+−])\$(\d{1,3}(?:,\d{3})*) per quarter, Inference \$(\d+) per run, (\d+) runs"/g)])
    .filter(group => group.length === 20);
  check(charts.length === 1, 'published points');
  const models = (JSON.parse(json) as { board: { models: Record[] } }).board.models;
  const shared = new Map(models.map(m => [m.name, m]));
  check(models.length === 18 && shared.size === 18, 'report roster');
  const seen = new Set<string>();
  const rows: MeasureRow[] = [];
  for (const [, label, sign, dollars, fee, count] of charts[0]) {
    const profit = Number(dollars.replaceAll(',', '')) * (sign === '−' ? -1 : 1);
    const cost = Number(fee), runs = Number(count);
    check(!seen.has(label) && runs > 0 && runs <= 54 && Number.isSafeInteger(cost), 'identity or run count');
    seen.add(label);
    const report = shared.get(label);
    if (report) {
      check(report.runs === runs && Number.isFinite(report.profitUsd.all) && Number.isFinite(report.costPerRunUsd) &&
        Math.abs(report.profitUsd.all - profit) <= 0.5 && Math.abs(report.costPerRunUsd - cost) <= 0.5,
        'shared results for ' + label);
      continue;
    }
    check(label === 'GPT-6.3 Astra' || label === 'Muse Ember 1.1', 'additional agents');
    const model = resolve(label);
    check(model, 'model identity');
    rows.push({ label, values: [profit, cost, runs], model });
  }
  check(rows.length === 2 && models.every(m => seen.has(m.name)), 'overlap');
  return {
    key: 'oro-profit-20261217', title: 'Additional quarterly results from ORO', source: oroPage, retrieved,
    locator: 'Profit versus inference cost chart, accessible labels. The leaderboard dates the update to December 17, 2026.',
    condition: 'ORO reports mean profit across 18 tasks and rounds profit and inference cost to whole dollars. The chart supplies the run counts.',
    columns: [
      { name: 'Profit', definition: 'Mean net profit per 90-day quarter.', unit: 'USD', better: 'higher', kind: 'score' },
      { name: 'Inference cost', definition: 'Mean inference cost per run.', unit: 'USD', better: 'lower', kind: 'stat' },
      { name: 'Runs', definition: 'Number of scored runs on the chart.', unit: 'runs', better: null, kind: 'stat' },
    ],
    rows,
  };
}
