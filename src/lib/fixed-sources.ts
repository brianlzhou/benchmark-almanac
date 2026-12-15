// The importer flag 'paper' means fixed scores, including some launch posts, CSV files and charts.
// Review each board's actual citation. A sibling version, another URL or a live board does not inherit it.
const reports = new Map([
  ['babylm-challenge', 'https://github.com/babylm/submissions2023/blob/1c01b60e2c66afccda03482cc4dc77385cf69434/model_summary.csv'],
  ['cognition-codesearch-eval', 'https://cognition.com/blog/swe-grep'],
  ['cohere-north-internal-evals', 'https://cohere.com/blog/command-a-plus'],
  ['cortex-analyst-multi-turn-snowflake', 'https://web.archive.org/web/20260720041822/https://www.snowflake.com/en/blog/engineering/cortex-analyst-multi-turn-conversations-support/'],
  ['cursorbench', 'https://cursor.com/blog/composer-2'],
  ['duetbench-2', 'https://decagon.ai/blog/duetbench-2'],
  ['ifscale', 'https://distylai.github.io/IFScale/'],
  ['instinct-next-edit', 'https://blog.continue.dev/instinct/'],
  ['interactive-avatar-benchmark', 'https://newmeasure.ai/interaction-arena'],
  ['parse-document-financial-tables-snowflake', 'https://web.archive.org/web/20260718215859/https://www.snowflake.com/en/blog/engineering/enterprise-scale-document-ai/'],
  ['predibench', 'https://github.com/PresageLabs/PrediBench/blob/7599973b807463b67f17bf2ffa3d44b0872e9229/predibench-frontend-react/src/content/about.md#results'],
  ['spatial-agent-index', 'https://www.axisspatial.com/blog/same-model-different-harness'],
  ['spatial-intelligence-index', 'https://www.axisspatial.com/blog/geospatial-ai-benchmark#first-results'],
]);

type Board = { static?: 'paper'; url: string };

export function fixedSource(id: string, board?: Board): 'paper' | 'report' | undefined {
  if (board?.static !== 'paper') return undefined;
  return reports.get(id) === board.url ? 'report' : 'paper';
}

export function fixedTitle(name: string, source: 'paper' | 'report'): string {
  return `the ${name.replace(/^The /, '')} ${source}`;
}

// The catalog citation describes the benchmark. It can be a different work from the results source.
const methods = new Map([
  ['spatial-agent-index', 'https://www.axisspatial.com/arena/methodology/agent-index#v1-19-october-2026-to-13-november-2026'],
  ['spatial-intelligence-index', 'https://www.axisspatial.com/arena/methodology/intelligence-index#v1-19-october-2026-to-13-november-2026'],
]);

export function citationLabel(id: string, url: string): 'Paper' | 'Report' | 'Methodology' {
  if (methods.get(id) === url) return 'Methodology';
  return reports.get(id) === url ? 'Report' : 'Paper';
}

export function boardLabel(id: string, kind: 'live' | 'paper' | 'none', board?: Board): string {
  if (kind === 'paper') return fixedSource(id, board) === 'report' ? 'Report' : 'Paper';
  return kind === 'live' ? 'Live' : 'No board';
}
