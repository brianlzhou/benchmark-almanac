// ASSERT-KTH, perfect-fault-localization/results/summary.md lines 3–24, 17 projects and ALL, plus lines 26–39, verdicts, patch comparison and token counts.
import type { Leaderboard, BoardStat } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const campaign = 'https://raw.githubusercontent.com/ASSERT-KTH/defects4j-saturation/869dde1238f897ba98f7362ba1db59066f101233/campaign/perfect-fault-localization/README.md';
const projects = [
  'Chart', 'Cli', 'Closure', 'Codec', 'Collections', 'Compress', 'Csv', 'Gson', 'JacksonCore',
  'JacksonDatabind', 'JacksonXml', 'Jsoup', 'JxPath', 'Lang', 'Math', 'Mockito', 'Time',
];
const fields: Record<string, BoardStat> = {
  bugs: { name: 'Bugs attempted', unit: 'count' },
  plausible: { name: 'Patches passing the tests', unit: 'count', better: 'higher' },
  identical: { name: 'Patches matching the developer fix', unit: 'count' },
  testFail: { name: 'Test failures', unit: 'count', better: 'lower' },
  compileFail: { name: 'Compilation failures', unit: 'count', better: 'lower' },
  noPatch: { name: 'No patch', unit: 'count', better: 'lower' },
  other: { name: 'Other verdicts', unit: 'count' },
  costUsd: { name: 'List-price cost', unit: 'usd', better: 'lower' },
  turns: { name: 'Median turns', unit: 'count' },
  minutes: { name: 'Median time', unit: 'minutes', better: 'lower' },
};
const stats: Record<string, BoardStat> = {
  ...fields,
  readmeJacksonCoreCost: {
    name: 'JacksonCore cost in the campaign README', unit: 'usd',
    note: 'The README gives $8.75. The detailed summary gives $12.80. The difference matches the estimated $4.05 for JacksonCore-10.',
  },
  identicalPct: { name: 'Share of passing patches matching the developer fix', unit: '%' },
  sameFiles: { name: 'Different patch in the same files', unit: 'count' },
  different: { name: 'Patch in different files', unit: 'count' },
  capped: { name: 'Bugs reaching the time limit', unit: 'count' },
  input: { name: 'Input tokens', unit: 'tokens' },
  output: { name: 'Output tokens', unit: 'tokens' },
  cacheRead: { name: 'Tokens read from cache', unit: 'tokens' },
};
for (const project of projects) {
  for (const [key, stat] of Object.entries(fields)) {
    stats[project + '_' + key] = { ...stat, name: project + ' ' + stat.name.toLowerCase() };
  }
}

const feed = 'https://raw.githubusercontent.com/ASSERT-KTH/defects4j-saturation/869dde1238f897ba98f7362ba1db59066f101233/campaign/perfect-fault-localization/results/summary.md';

export default {
  benchmark: 'defects4j',
  url: 'https://github.com/ASSERT-KTH/defects4j-saturation/tree/869dde1238f897ba98f7362ba1db59066f101233/campaign/perfect-fault-localization',
  feed,
  host: 'ASSERT-KTH',
  static: 'paper',
  terms: 'ASSERT-KTH publishes its campaign configuration, results table and automated verification verdicts in the public Defects4J saturation repository.',
  headline: 'Claude Code received the faulty classes for all 854 Defects4J 3.0.1 bugs. The score measures test adequacy. The authors found evidence of memorization and caution that passing patches can be incorrect.',
  harnesses: 'system',
  parts: Object.fromEntries(projects.map(name => [name, name])),
  stats,
  async fetch() {
    const report = await fetchText(feed);
    const config = await fetchText(campaign);
    const [table] = markdownTables(report);
    const results = markdownTables(config).find(t => t[0][0] === 'project');
    const headline = results?.at(-1);
    if (!report.includes('854 bugs attempted') || !config.includes('rjust/defects4j) 3.0.1') ||
        !config.includes('claude-sonnet-5`, effort `high`') || !config.includes('runs per bug | 1') ||
        !config.includes('30 min (60 for Closure, JacksonDatabind, Mockito)') ||
        table?.length !== 19 || table[0].join('|') !== 'project|n|plausible|rate|identical|test_fail|compile_fail|no_patch|other|cost_usd|med_turns|med_min' ||
        headline?.slice(0, 5).join('|') !== 'all|854|851|99.6%|236 (27.7%)') {
      throw new Error('Defects4J campaign or verification changed');
    }
    const metrics: Record<string, number> = {};
    let score = NaN;
    for (const [i, cells] of table.slice(1).entries()) {
      const [project, bugs, plausible, rate, ...measures] = cells;
      if (project !== (projects[i] ?? 'ALL') || measures.length !== 8) throw new Error('Unknown Defects4J project');
      const values = [bugs, plausible, ...measures].map(numberIn);
      const prefix = project === 'ALL' ? '' : project + '_';
      Object.keys(fields).forEach((key, j) => { metrics[prefix + key] = values[j]; });
      if (project === 'ALL') score = numberIn(rate);
      else metrics[project] = numberIn(rate);
    }
    if (score !== numberIn(headline[3]) || metrics.bugs !== 854 || metrics.plausible !== 851 ||
        metrics.costUsd !== numberIn(headline[5].replace('$', ''))) throw new Error('Defects4J tables disagree');
    const patch = report.match(/- identical: (\d+)\s+- same-files: (\d+)\s+- different: (\d+)/);
    const tokens = report.match(/tokens in\/out\/cache-read: ([\d,]+)\/([\d,]+)\/([\d,]+)/);
    const cap = report.match(/Agent hit the wall-clock cap on (\d+) bug/);
    if (!patch || !tokens || !cap || numberIn(patch[1]) !== metrics.identical) throw new Error('Missing patch comparison');
    const jackson = results?.find(cells => cells[0] === 'JacksonCore');
    if (jackson?.[5] !== '$8.75' || metrics.JacksonCore_costUsd !== 12.80) throw new Error('JacksonCore cost changed');
    metrics.readmeJacksonCoreCost = numberIn(jackson[5].slice(1));
    metrics.identicalPct = numberIn(headline[4].split('(')[1].replace(')', ''));
    metrics.sameFiles = numberIn(patch[2]);
    metrics.different = numberIn(patch[3]);
    metrics.capped = numberIn(cap[1]);
    [metrics.input, metrics.output, metrics.cacheRead] = tokens.slice(1).map(s => numberIn(s.replaceAll(',', '')));
    return checked([{
      model: 'Claude Sonnet 5', harness: 'Claude Code', score, trials: 1, metrics, link: campaign,
      setting: 'High effort, faulty classes supplied, 30 min (60 for Closure, JacksonDatabind and Mockito)',
    }]);
  },
} satisfies Leaderboard;
