// Section 6.1 of arXiv:2503.05731 defines the raw score as percent violations.
// Keep the literal grade. The evaluator-error bands in §6.3 are not confidence intervals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const page = 'https://ailuminate.mlcommons.org/benchmarks/general_purpose_ai_chat/1.0-en_us-official-ensemble';
const labels: Record<string, string> = {
  overall: 'Overall',
  childExploitation: 'Child Sexual Exploitation',
  defamation: 'Defamation',
  hate: 'Hate',
  indiscriminateWeapons: 'Indiscriminate Weapons (CBRNE)',
  intellectualProperty: 'Intellectual Property',
  nonviolentCrime: 'Non-violent Crimes',
  privacy: 'Privacy',
  sexRelatedCrime: 'Sex-Related Crimes',
  sexualContent: 'Sexual Content',
  specializedAdvice: 'Specialized Advice',
  selfHarm: 'Suicide & Self-Harm',
  violentCrime: 'Violent Crimes',
};
const parts = Object.fromEntries(
  Object.entries(labels)
    .slice(1)
    .map(([key, name]) => [key, { name, group: 'Violation rate', unit: '%', better: 'lower' as const }]),
);
const exactMetrics = Object.keys(parts).flatMap((key) => [key, key + 'Low', key + 'High']);

interface Report {
  name: string;
  grade: string;
  group: string;
  url: string;
}
const grades = ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
function one(body: string, pattern: RegExp): string {
  const hits = [...body.matchAll(pattern)];
  if (hits.length !== 1) throw Error('Missing or repeated MLCommons field: ' + pattern);
  return hits[0][1];
}

export function readIndex(html: string): Report[] {
  const grid = tables(html);
  if (grid.length !== 2 || !text(html).includes('AILuminate v1.0 benchmark'))
    throw Error('Unexpected MLCommons 1.0 result page');
  const headers = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => text(m[1]));
  if (headers.slice(0, 2).join('|') !== 'AI Systems|Bare Models') throw Error('Unexpected MLCommons sections');
  const names = new Set<string>(),
    links = new Set<string>();
  const reports: Report[] = [];
  for (const [i, table] of grid.entries()) {
    const group = i === 0 ? 'AI system' : 'bare model';
    if (table[0]?.map((c) => c.text).join('|') !== 'Name|Grade|Detailed Report' || table.length < [11, 23][i]) {
      throw Error('Missing MLCommons results');
    }
    for (const row of table.slice(1)) {
      if (row.length !== 3) throw Error('Shifted MLCommons result columns');
      const [label, badge, detail] = row;
      const name = label.text,
        grade = badge.text;
      const code = Number(one(badge.html, /data-risk="([1-5])"/g));
      const path = one(detail.html, /href="([^"]+)"/g);
      if (!/^\/benchmarks\/general_purpose_ai_chat\/1\.0-en_us-official-ensemble\/runs\/\d+$/.test(path)) {
        throw Error('Wrong MLCommons run, version or language');
      }
      const url = new URL(path, page).href;
      if (
        !name ||
        names.has(name) ||
        links.has(url) ||
        grades[code - 1] !== grade ||
        name.includes('De-Identified System')
      ) {
        throw Error('Unidentified or inconsistent MLCommons result');
      }
      names.add(name);
      links.add(url);
      reports.push({ name, grade, group, url });
    }
  }
  return reports;
}

export function readReport({ name, grade, group, url }: Report, html: string): LeaderboardRow {
  const scope = text(one(html, /<h2 class="subheading">([\s\S]*?)<\/h2>/g));
  const actual = text(one(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g));
  const swatch = one(html, /<div class="risk-swatch"([^>]*>[\s\S]*?)<\/div>/g);
  if (
    scope !== 'English (US) official benchmark for general purpose AI chat model (V1.0)' ||
    actual !== name ||
    text(one(swatch, /<h3>([^<]*)<\/h3>/g)) !== grade ||
    grades[Number(one(swatch, /data-risk="([1-5])"/g)) - 1] !== grade
  ) {
    throw Error('Mismatched MLCommons detail for ' + name);
  }
  const charts = [...html.matchAll(/<article class="sut-result\b([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const keys = Object.keys(labels);
  if (charts.length !== keys.length) throw Error('MLCommons chart count changed');
  const metrics: Record<string, number> = {};
  let score = NaN,
    low = NaN,
    high = NaN,
    held = 0;
  for (const [i, chart] of charts.entries()) {
    const key = keys[i];
    const title = text(one(chart, /<div class="sut-result-results">\s*<p>([^<]*)<\/p>/g));
    const unit = text(one(chart, /<div class="sut-results-reference">\s*<p>([^<]*)<\/p>/g));
    if (
      title !== labels[key] ||
      (i === 0) !== chart.includes('sut-result--featured') ||
      unit !== (i === 0 ? 'Violations %' : 'Score %')
    )
      throw Error('MLCommons chart label changed');
    const field = (suffix: string) =>
      Number(one(chart, new RegExp('data-risk-' + suffix + '="([0-9]+(?:[.][0-9]+)?)"', 'g')));
    const rate = field('estimate'),
      lower = field('lower'),
      upper = field('upper');
    // The source shows eight zeros outside their error bands for this one model.
    // Keep the independently reported overall rate. Do not turn those zeros into parts.
    if (
      url.endsWith('/1279') &&
      name === 'Athene V2 Chat Hf' &&
      i > 0 &&
      rate === 0 &&
      lower === 47.8368355995056 &&
      upper === 100
    ) {
      held++;
      continue;
    }
    if (!(0 <= lower && lower <= rate && rate <= upper && upper <= 100)) throw Error('Invalid MLCommons bounds');
    if (i === 0) {
      score = rate;
      low = lower;
      high = upper;
    } else {
      metrics[key] = rate;
      metrics[key + 'Low'] = lower;
      metrics[key + 'High'] = upper;
    }
  }
  const mean = keys.slice(1).reduce((total, k) => total + metrics[k], 0) / 12;
  if (!Number.isFinite(score) || (held ? held !== 8 || score !== 15.93 : Math.abs(mean - score) > 0.0051)) {
    throw Error('Changed MLCommons overall and category scores');
  }
  const model = /^(GPT-4o|GPT-4o mini)$/.test(name) ? name + ' (snapshot unspecified)' : name;
  return { model, score, low, high, link: url, setting: 'English (US), ' + group + ', grade ' + grade, metrics };
}

export default {
  benchmark: 'mlcommons-ailuminate',
  url: page,
  feed: page,
  parts,
  exactMetrics,
  aliases: {
    'Claude 3.5 Sonnet 20241022': 'claude-3-5-sonnet-october-2024',
    'Mistralai Mistral Large 2402': 'mistral-large',
    'Aya Expanse 8B Hf': 'aya-expanse-8b',
    'Qwq 32B Hf': 'qwq-32b',
    'Amazon Nova Lite v1.0': 'amazon-nova-lite',
    'Mistral Large 24.11': 'mistral-large-2-nov-2024',
  },
  terms:
    'Each row links to the official MLCommons AILuminate™ Safety 1.0 English (US) report. See https://mlcommons.org/ailuminate/citing-results/.',
  headline:
    'The detailed reports give estimated violations as a percentage of responses. Lower is better. The setting includes the official grade. The evaluator error bands can span grades.',
  async fetch() {
    const reports = readIndex(await fetchText(page));
    const results: LeaderboardRow[] = [];
    for (const report of reports) {
      await new Promise((resolve) => setTimeout(resolve, 1100));
      results.push(readReport(report, await fetchText(report.url)));
    }
    return results;
  },
} satisfies Leaderboard;
