// SemaPLC tests how well agents implement control logic within existing projects.
// Table II first reports integrated compilation on 65 tasks, then static and dynamic behavior.
import type { Leaderboard } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
const url = 'https://arxiv.org/html/2608.18565';
export default {
  benchmark: 'semaplc-project-context', static: 'paper', url, feed: url,
  terms: 'The authors publish Tables II–IV on arXiv. https://arxiv.org/abs/2608.18565',
  headline: 'The headline is the integrated compilation rate, the first of three separate measures in Table II.',
  parts: Object.fromEntries([{ key: 'staticBehavior', name: 'Static behavior', unit: '%' },
    { key: 'dynamicBehavior', name: 'Dynamic behavior', unit: '%' }].map(({ key, ...part }) => [key, part])),
  stats: {
    runtimeFailed: { name: 'Runtime check failed', unit: '%', better: 'lower' },
    runtimeNotBuilt: { name: 'Runtime outcome / not built or run', unit: '%', better: 'lower' },
    runtimePortMissing: { name: 'Runtime outcome / port missing', unit: '%', better: 'lower' },
    runtimeNormal: { name: 'Runtime outcome / wrong value (normal)', unit: '%', better: 'lower' },
    runtimeBreach: { name: 'Runtime outcome / wrong value (breach)', unit: '%', better: 'lower' },
    interactionTokensK: { name: 'Mean interaction tokens per task', unit: 'thousands', note: 'Table III reports tokens in thousands across the full project configuration.' },
    interactionRequests: { name: 'Mean requests per task', unit: 'count' },
  },
  async fetch() {
    const html = await paperHtml(url);
    const tables = paperTables(html).map(grid);
    const table = tables.find(t =>
      t[1]?.[0] === 'Method' && t[1]?.[8] === 'Worst' && t[2]?.[0] === 'Integrated compilation');
    if (!table) throw new Error('Missing Table II project-context results');
    const section = (name: string) => {
      const start = table.findIndex(r => r.every(s => s === name));
      if (start < 0) throw new Error('Missing section: ' + name);
      return table.slice(start + 1, start + 5);
    };
    const compilation = section('Integrated compilation');
    const staticRows = section('Static behavior');
    const dynamicRows = section('Dynamic behavior');
    const ablation = tables.find(t => t[0]?.join('|') === 'Verification layers|Comp.|Stat.|Dyn.|Tok.|Reqs.');
    const full = ablation?.find(r => r[0] === '+ Runtime (full)');
    const outcomes = tables.find(t => t[0]?.join('|') === 'Outcome|None|+Spec|+Compile|+Runtime');
    const amount = full?.[4].match(/^(\d+)k$/);
    if (!amount || !full || !outcomes || !html.includes('DeepSeek-V4-Flash, 65 project tasks') ||
        outcomes.slice(1).map(r => r[0]).join('|') !==
        'Check failed|not built/run|port missing|wrong value (normal)|wrong value (breach)|Correct')
      throw new Error('SemaPLC project outcome table changed');
    const rows = compilation.flatMap((r, i) => {
      if (r[0] !== staticRows[i][0] || r[0] !== dynamicRows[i][0]) throw new Error('Harness mismatch');
      return table[1].slice(1, 8).map((name, j) => {
        const col = j + 1;
        const model = [table[0][col], name].filter(Boolean).join(' ');
        const match = model === 'DeepSeek V4-Flash' && r[0] === 'SemaPLC';
        if (match && (full[1] !== r[col] || full[2] !== staticRows[i][col] ||
            full[3] !== dynamicRows[i][col] || full[3] !== outcomes[6][4]))
          throw new Error('SemaPLC full configuration is inconsistent across Tables II–IV');
        return { model, harness: r[0],
          score: numberCell(r[col]), metrics: {
            ...(match ? {
              runtimeFailed: numberCell(outcomes[1][4]), runtimeNotBuilt: numberCell(outcomes[2][4]),
              runtimePortMissing: numberCell(outcomes[3][4]), runtimeNormal: numberCell(outcomes[4][4]),
              runtimeBreach: numberCell(outcomes[5][4]), interactionTokensK: Number(amount[1]),
              interactionRequests: numberCell(full[5]),
            } : {}),
            staticBehavior: numberCell(staticRows[i][col]),
            dynamicBehavior: numberCell(dynamicRows[i][col]) } };
      });
    });
    return checked(rows, 28);
  },
} satisfies Leaderboard;
