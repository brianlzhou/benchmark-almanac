import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { count, csvBoard, mdBoard, percent, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const root = 'https://raw.githubusercontent.com/dailydotdev/slop-bench/main/';
const feed = root + 'README.md';
const header = 'entrant,agent,setup,name,pages,built_pct,slopcop_median,slopcop_ci_low,slopcop_ci_high,slopcop_best,slopcop_worst,invented_pct,social_proof_pct,invented_other_pct,derived_numbers_pct,invented_legacy_pct,invented_numbers_median,works_pct,axe_median,phone_broken_pct,cut_off_pct,generated_images_pct,partial_load_pct,skill_versions,cost_median,cost_total,tokens_median,minutes_median,dailydev_posts_90d,dailydev_upvotes_90d,house_style,across_briefs,vs_no_skill,vs_other_agent,style_why,rank,tie_with_above';
const stats: Record<string, BoardStat> = {
  meanRank: { name: 'Rank by mean within model', unit: 'count', better: 'lower' },
  pages: { name: 'Pages', unit: 'count' },
  slopcop_median: { name: 'Median slop score', unit: 'score', better: 'lower' },
  slopcop_ci_low: { name: 'Median 95% lower bound', unit: 'score' },
  slopcop_ci_high: { name: 'Median 95% upper bound', unit: 'score' },
  slopcop_best: { name: 'Best slop score', unit: 'score', better: 'lower' },
  slopcop_worst: { name: 'Worst slop score', unit: 'score', better: 'lower' },
  rank: { name: 'Rank by median within batch', unit: 'count', better: 'lower' },
  tieWithAbove: { name: 'Tie with preceding median rank', unit: 'count', note: 'One means the authors mark a tie.' },
  tokens_median: { name: 'Median token use', unit: 'tokens', better: 'lower' },
  minutes_median: { name: 'Median agent time', unit: 'minutes', better: 'lower' },
  cost_median: { name: 'Median cost per page at API prices', unit: 'usd', better: 'lower' },
  skill_versions: { name: 'Skill versions', unit: 'count' },
  invented_numbers_median: { name: 'Median invented numbers', unit: 'count', better: 'lower' },
  axe_median: { name: 'Median axe findings', unit: 'count', better: 'lower' },
};
const rates = {
  built_pct: 'Built pages', invented_pct: 'Unsupported claims', social_proof_pct: 'Unsupported social proof',
  invented_other_pct: 'Other unsupported claims', derived_numbers_pct: 'Derived numbers',
  invented_legacy_pct: 'Legacy invented content measure', works_pct: 'Working pages',
  phone_broken_pct: 'Broken phone layout', cut_off_pct: 'Cut off', generated_images_pct: 'Generated images',
  partial_load_pct: 'Partial load',
};
for (const [key, name] of Object.entries(rates)) stats[key] = { name, unit: '%' };
for (const [key,name] of Object.entries({house_style:'House style', across_briefs:'Across briefs', vs_no_skill:'Compared with no skill', vs_other_agent:'Compared with other agent'})) {
  stats[key] = { name, unit: 'score' };
}

function setupName(label: string) {
  return label.replace(/^\[([^\]]+)\]\(https:\/\/[^)]+\)$/, '$1')
    .replace(' (baseline)', '').replace(' (@luinlee)', '').replace(' (write, lint, build)', '').replace(', from awesome-design-md', '');
}

type Entry = { model: string; harness: string; setup: string; mean: number; rank?: number; cost?: number; claims?: number };

export function slopRows(text: string, prod: string, baselines: string, opus56: string) {
  requireBoard(text.includes("averages over each setup's 25 pages") && text.includes('All five ran at medium effort') &&
    text.includes('Every setup built every page 5 times') && text.includes('cost is our estimate from those tokens') &&
    text.includes('Claude Code reports what each page would cost at API prices') &&
    text.includes('Claude Code ran Opus 5.5, Opus 5.6 and Fable 5.2') && text.includes('Codex ran GPT-6.2 Sol and GPT-6.3 Astra') &&
    text.includes('Opus 5.6 ran later (Dec 22, 2026)') &&
    text.includes('2.1.354; Opus 5.5 ran on 2.1.337') && text.includes('500 pages, Opus 5.6 across all 20 setups'),
    'Slop Bench mean, run date or model scope');
  const matrix = mdBoard(text, ['Setup','Opus 5.5 score','Opus 5.6 score','GPT-6.2 Sol score',
    'Cost for 25 pages (Opus 5.5 / Opus 5.6 / Sol)','Made-up claims (Opus 5.5 / Opus 5.6 / Sol)']);
  const short = mdBoard(text, ['Your AI','Best result','Then','Nothing installed']);
  requireBoard(short.length === 5 && matrix.length === 20, 'Slop Bench coverage');
  const primary: Entry[] = [];
  const later: Entry[] = [];
  const extra: Entry[] = [];
  // The README groups scores by setup. The CSV ranks belong to three independent batches.
  const columns = [
    { model: 'Opus 5.5', harness: 'Claude Code', batch: primary },
    { model: 'Opus 5.6', harness: 'Claude Code', batch: later },
    { model: 'GPT-6.2 Sol', harness: 'Codex', batch: primary },
  ];
  for (const [label, opus, newer, sol, costs, claims] of matrix) {
    const amounts = costs.split(' / '), rates = claims.split(' / ');
    requireBoard(amounts.length === 3 && rates.length === 3, 'three costs and claim shares');
    for (const [i,result] of [opus,newer,sol].entries()) {
      const { model, harness, batch } = columns[i];
      const match = result.match(/^([\d.]+) \(#(\d+)\)$/);
      requireBoard(match && /^\$\d+$/.test(amounts[i]), 'mean, rank or price');
      batch.push({
        model, harness, setup: setupName(label),
        mean: value(match[1]), rank: count(match[2],matrix.length), cost: value(amounts[i].slice(1),0,Infinity), claims: percent(rates[i]),
      });
    }
  }
  for (const name of ['Claude Code, Fable 5.2', 'Codex, GPT-6.3 Astra']) {
    const refs = short.filter(x => x[0] === name);
    requireBoard(refs.length === 1, name + ' baseline');
    const [harness, model] = name.split(', ');
    const [,best,second,none] = refs[0];
    const prompt = [best,second].filter(x => x.startsWith('One-line prompt, '));
    requireBoard(prompt.length === 1 && (!second || best === 'Nothing installed, ' + none), 'one-line prompt result');
    extra.push({ model,harness,setup:'No skill',mean:value(none) },
      { model,harness,setup:'One-line prompt',mean:value(prompt[0].slice('One-line prompt, '.length)) });
  }
  for (const { model, harness, batch } of columns) {
    const group = batch.filter(r => r.model === model);
    const checks = short.filter(r => r[0] === harness + ', ' + model);
    group.sort((a,b) => a.rank! - b.rank!);
    requireBoard(group.every((r,i) => r.cost! > 0 && r.rank === i + 1 && (!i || group[i - 1].mean <= r.mean)),
      'mean ordering or cost');
    requireBoard(group.length === matrix.length && checks.length === 1 &&
      group.find(r => r.setup === 'No skill')?.mean === value(checks[0][3]) &&
      group[0].mean === value(checks[0][1].split(', ').at(-1)) && group[1].mean === value(checks[0][2].split(', ').at(-1)),
      'mean rankings or baseline');
  }
  const rows: LeaderboardRow[] = [];
  const setupIds = new Map<string,string>();
  for (const [file, group] of [[prod,primary], [baselines,extra], [opus56,later]] as const) {
    const summaries = csvBoard(file,header);
    requireBoard(summaries.length === group.length && new Set(summaries.map(r=>r.entrant)).size === group.length, 'Slop Bench report coverage');
    requireBoard(summaries.every((r,i) => count(r.rank) === i+1 &&
      (!i || value(summaries[i-1].slopcop_median) <= value(r.slopcop_median))), 'report rank');
    const reports = new Map<string,Record<string,string>>();
    for (const r of summaries) {
      const harness = r.agent === 'claude-code' ? 'Claude Code' : 'Codex';
      // opus56-1 contains Claude Code only. It omits the suffix and has no cross-agent comparison.
      const suffix = ' (' + harness + ')';
      requireBoard(['claude-code','codex'].includes(r.agent) && r.entrant === r.agent+'__'+r.setup && r.pages === '25' &&
        (group === later ? r.agent === 'claude-code' && !r.vs_other_agent : r.name.endsWith(suffix)),
        'Slop Bench report identity');
      const setup = setupName(group === later ? r.name : r.name.slice(0,-suffix.length));
      if (!setupIds.has(setup)) setupIds.set(setup, r.setup);
      const key = harness + '/' + setup;
      requireBoard(r.setup && setupIds.get(setup) === r.setup && !reports.has(key), 'Slop Bench setup mismatch');
      reports.set(key,r);
    }
    for (const entry of group) {
      const { model, harness, setup, mean } = entry;
      const key = harness + '/' + setup;
      const report = reports.get(key);
      requireBoard(report, 'missing report for ' + key);
      reports.delete(key);
      const metrics: Record<string, number> = {};
      for (const k of Object.keys(stats)) {
        if (['meanRank','tieWithAbove'].includes(k)) continue;
        if (group === later && k === 'vs_other_agent') continue;
        if (!report[k] && (k === 'skill_versions' || k === 'cost_median' || (k === 'vs_no_skill' && setup === 'No skill'))) continue;
        metrics[k] = value(report[k], 0, stats[k].unit === '%' ? 100 : Infinity);
      }
      requireBoard(metrics.minutes_median > 0 && metrics.tokens_median > 0 &&
        Object.keys(rates).every(k => metrics[k] % 4 === 0), 'page denominator or usage');
      requireBoard(['true','false'].includes(report.tie_with_above) &&
        metrics.slopcop_ci_low <= metrics.slopcop_median && metrics.slopcop_median <= metrics.slopcop_ci_high &&
        metrics.slopcop_best <= mean && mean <= metrics.slopcop_worst, 'median interval or mean bounds');
      metrics.tieWithAbove = Number(report.tie_with_above === 'true');
      if (entry.rank) metrics.meanRank = entry.rank;
      if (entry.claims !== undefined) requireBoard(entry.claims === metrics.invented_pct, 'claims summary');
      // The README rounds to dollars. Only the Claude Code reports give precise API-equivalent costs.
      let cost = entry.cost;
      if (harness === 'Claude Code') {
        const detailed = value(report.cost_total,0,Infinity);
        requireBoard(detailed > 0 && metrics.cost_median > 0 && (cost === undefined || Math.abs(cost - detailed) <= .5), 'Claude Code cost reconciliation');
        cost = detailed;
      } else requireBoard(!report.cost_total && !report.cost_median, 'new Codex price evidence');
      rows.push({ model, harness, setting: setup + ' · medium effort', score: mean, trials: 5, metrics,
        ...(group === later ? { date: '2026-12-22' } : {}),
        ...(cost !== undefined ? { cost, preserveCostPrecision: true } : {}), preserveScorePrecision: true });
    }
    requireBoard(!reports.size, 'unmatched Slop Bench report');
  }
  requireBoard(setupIds.size === matrix.length && new Set(setupIds.values()).size === matrix.length, 'Slop Bench setup coverage');
  return unique(rows,64);
}

export default {
  benchmark: 'slop-bench-daily-dev', url: 'https://github.com/dailydotdev/slop-bench', feed,
  terms: 'Slop Bench by daily.dev publishes these results under CC BY 4.0 at https://github.com/dailydotdev/slop-bench.',
  headline: 'Lower mean scores indicate fewer patterns across 25 pages. Claude Code costs use API prices. GPT-6.2 Sol costs are estimates. The confidence intervals apply to medians.',
  aliases: { 'Opus 5.5': 'claude-opus-5-5', 'Opus 5.6': 'claude-opus-5-6', 'Fable 5.2': 'claude-fable-5-2' },
  harnesses: 'system', costPer: 'run', stats, exactMetrics: Object.keys(stats),
  async fetch() {
    return slopRows(
      await fetchText(feed),
      await fetchText(root + 'reports/prod-1/setups.csv'),
      await fetchText(root + 'reports/models-1/setups.csv'),
      await fetchText(root + 'reports/opus56-1/setups.csv'),
    );
  },
} satisfies Leaderboard;
