// Use the published 54-benchmark median. A text-only model, the best-of-seven
// composite and record-removal controls must never become full-suite rows.
import type { BoardPart, BoardStat, Leaderboard } from './types.ts';
import { createHash } from 'node:crypto';
import { scoreValues } from '../lib/score-precision.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

// The December release expands the suite to 61. Keep all three sources on
// the authors' 54-benchmark release, including its 45 shared text tasks.
const revision = 'ae4aef06a7a78b8e9f7e22ecc431a0c9576fb1a7';
const root = 'https://raw.githubusercontent.com/kejunying-lab/RawSci-Bench/' + revision + '/';
const files = {
  'README.md': '1b8f0b0dfd29cf1ab0bd645d7d641f5476eb5a22f10a89a32cf81b0b30c5446b',
  'docs/index.html': '5bab829b626428c5f39f66e810dfaee63cb27badc3ce116f1739fbc1dffcd9af',
  'data/scores.csv': '9c4f3f427243d4c69419a6f942a2d8ba715d9231302a9358bfdb45e776fc881a',
};
async function releaseFile(path: keyof typeof files) {
  const body = await fetchText(root + path, { redirect: 'error', credentials: 'omit' });
  if (createHash('sha256').update(body).digest('hex') !== files[path])
    throw new Error('RawSci-Bench 54-benchmark release changed at ' + path);
  return body;
}
type Model = { id: string; label: string; tier: string; done: number; eligible: number; status: string; scored: boolean };
type Published = {
  score: number; skill: number; lo: number | null; hi: number | null; slo: number | null; shi: number | null;
  n_outranked: number | null; position: number | null; unparseable: number; above: boolean; exact: boolean;
};
type Test = {
  id: string; name: string; domain: string; metric: string; higher: boolean;
  spec_n_published: number; models: Record<string, Published>; channel: string; paired_specialist: Fields[];
};
type Domain = { domain: string; count: number; models: Record<string, number> };
type Fields = Record<string, string>;
const budget: Record<string, BoardStat> = {
  record_calls: { name: 'Calls with the record', unit: 'count' },
  median_seconds: { name: 'Median call duration', unit: 'seconds', better: 'lower' },
  max_seconds: { name: 'Maximum call duration', unit: 'seconds', better: 'lower' },
  median_visible_chars: { name: 'Median visible characters', unit: 'count' },
  median_total_input_tokens: { name: 'Median input tokens', unit: 'tokens' },
  median_cached_tokens: { name: 'Median cached tokens', unit: 'tokens' },
  median_output_tokens: { name: 'Median output tokens', unit: 'tokens' },
  median_reasoning_tokens: { name: 'Median reasoning tokens', unit: 'tokens' },
  max_reasoning_tokens: { name: 'Maximum reasoning tokens', unit: 'tokens' },
};
const stats: Record<string, BoardStat> = {
  above: { name: 'Intervals above baseline', unit: 'count', better: 'higher' },
  intervals: { name: 'Benchmarks with an interval', unit: 'count' },
  every: { name: 'Matched or beat every specialist', unit: 'count', better: 'higher' },
  half: { name: 'Matched or beat at least half the specialists', unit: 'count', better: 'higher' },
  one: { name: 'Matched or beat at least one specialist', unit: 'count', better: 'higher' },
  lists: { name: 'Benchmarks with comparable specialists', unit: 'count' },
  textAbove: { name: 'Text benchmarks above baseline by interval', unit: 'count', better: 'higher' },
  textIntervals: { name: 'Text benchmarks with an interval', unit: 'count' },
  ...budget,
};
function value(s: string) {
  if (!s || !Number.isFinite(Number(s))) throw new Error('Missing RawSci-Bench value');
  return Number(s);
}
const board: Leaderboard = {
  benchmark: 'rawsci-bench', static: 'paper', feed: root + 'README.md',
  url: 'https://github.com/kejunying-lab/RawSci-Bench/blob/' + revision + '/README.md#frontier-leaderboard',
  terms: 'The authors publish aggregate scores in the RawSci-Bench repository and project site.',
  headline: 'Median skill across all 54 benchmarks. Zero is the trivial baseline and one is the best possible value. The three text-only models lack nine image results.',
  stats,
  async fetch() {
    const md = await releaseFile('README.md');
    const header = 'Model|Median skill|Interval above baseline|Every specialist|At least half|At least one|Benchmarks with a list';
    const [table, extra] = markdownTables(md).filter(t => t[0].join('|') === header);
    if (!table || extra || !md.includes('completed all 54 benchmarks') ||
        !md.includes('45 text benchmarks') || !md.includes('single-turn pure LLM call') ||
        !md.includes('0 tools · 0 code · 0 fine-tuning')) throw new Error('Check RawSci-Bench protocol');
    const site = await releaseFile('docs/index.html');
    const modelStart = site.indexOf('"models":[{"id":');
    if (modelStart < 0 || modelStart !== site.lastIndexOf('"models":[{"id":')) throw new Error('Check RawSci-Bench roster');
    const models = jsonAfter<Model[]>(site.slice(modelStart), '"models":').filter(m => m.tier === 'frontier');
    const tests = jsonAfter<Test[]>(site, '<script type="application/json" id="data">{"tests":');
    const common = jsonAfter<Fields[]>(site, '"common_summary":');
    const costs = jsonAfter<Fields[]>(site, '"client_budgets":');
    const domains = jsonAfter<Domain[]>(site, '"domain_radar":');
    if (!site.includes('A positive difference favours the model.') ||
        tests.filter(t => t.channel === 'text').length !== 45 || tests.filter(t => t.channel === 'image').length !== 9 ||
        tests.filter(t => t.paired_specialist.length).length !== 16)
      throw new Error('Check RawSci-Bench channels and paired comparisons');
    const csv = parseCsv(await releaseFile('data/scores.csv')).filter(t => t.condition === 'record');
    if (tests.length !== 54 || new Set(tests.map(t => t.id)).size !== 54 || domains.length !== 6 ||
        domains.some(d => tests.filter(t => t.domain === d.domain).length !== d.count) ||
        models.length !== table.length - 2 || table.at(-1)?.[0] !== 'Best of seven' ||
        models.some(m => m.status !== 'complete' || !m.scored || m.eligible !== m.done || ![45, 54].includes(m.done) ||
          table.filter(t => t[0] === m.label).length !== 1)) throw new Error('Check RawSci-Bench task coverage');

    const parts: Record<string, BoardPart> = {
      text: { name: 'Text only', note: 'Median skill across the 45 shared text benchmarks.' },
    };
    const measures = { ...stats };
    const rows = models.filter(m => m.done === 54).map(({ id, label }) => {
      const cells = table.find(t => t[0] === label)!;
      const [a, b] = cells[2].split(' / ').map(value);
      const [every, half, one, lists] = cells.slice(3).map(value);
      const [main, otherMain] = common.filter(x => x.model === id && x.cohort === 'main_36');
      const [shared, otherShared] = common.filter(x => x.model === id && x.cohort === 'common_33_text');
      const [client, more] = costs.filter(x => x.model === id);
      const records = csv.filter(x => x.model === id);
      const score = value(cells[1]);
      // Cohort labels are historical. Enforce the explicit denominators instead of inferring them from names.
      if (!main || otherMain || main.tests !== '54' || !shared || otherShared || shared.tests !== '45' ||
          main.model !== id || value(main.median_skill) !== score || a !== value(main.above_floor) || b !== value(main.floor_defined) ||
          !client || more || records.length !== 54 || new Set(records.map(x => x.test)).size !== 54 ||
          a !== records.filter(x => x.above_floor === 'True').length ||
          b !== records.filter(x => x.above_floor !== '').length || !md.includes(label + ' ' + Number(shared.median_skill).toFixed(3)))
        throw new Error('RawSci-Bench coverage or summary mismatch for ' + label);
      const metrics: Record<string, number> = {
        above: a, intervals: b, every, half, one, lists, text: value(shared.median_skill),
        textAbove: value(shared.above_floor), textIntervals: value(shared.floor_defined),
      };
      const textTests = tests.filter(t => t.channel === 'text');
      if (metrics.textAbove !== textTests.filter(t => t.models[id].above).length ||
          metrics.textIntervals !== textTests.filter(t => t.models[id].lo != null).length)
        throw new Error('RawSci-Bench text interval totals disagree');
      for (const key of Object.keys(budget)) {
        if (client[key] !== '') metrics[key] = value(client[key]);
      }
      for (const d of domains) {
        const k = 'domain-' + d.domain.toLowerCase().replace(/[^a-z]+/g, '-');
        parts[k] = { name: d.domain, group: 'Domain', note: 'Median skill across ' + d.count + ' benchmarks.' };
        metrics[k] = d.models[id];
      }
      const ranked = tests.filter(t => t.spec_n_published > 0);
      if (lists !== ranked.length || every !== ranked.filter(t => t.models[id].n_outranked === t.spec_n_published).length ||
          half !== ranked.filter(t => (t.models[id].n_outranked ?? 0) * 2 >= t.spec_n_published).length ||
          one !== ranked.filter(t => (t.models[id].n_outranked ?? 0) > 0).length)
        throw new Error('RawSci-Bench specialist lists disagree');
      for (const t of tests) {
        const v = t.models[id];
        const r = records.find(x => x.test === t.id);
        if (!v || !r || !/^[a-z0-9-]+$/.test(t.id) || typeof t.higher !== 'boolean' ||
            v.skill !== value(r.skill) || v.score !== value(r.score) || v.unparseable !== value(r.unparseable) ||
            v.lo !== (r.lo ? value(r.exact_lo || r.lo) : null) || v.hi !== (r.hi ? value(r.exact_hi || r.hi) : null))
          throw new Error('RawSci-Bench test results disagree');
        const units = value(r.units), answered = value(r.answered), parsed = value(r.parsed);
        if (![units, answered, parsed, v.unparseable].every(n => Number.isInteger(n) && n >= 0) ||
            !units || units > answered || parsed + v.unparseable !== answered ||
            r.above_floor !== (v.lo == null ? '' : v.above ? 'True' : 'False') ||
            v.exact !== Boolean(r.exact_lo && r.exact_hi)) throw new Error('Invalid RawSci-Bench denominator or interval');
        const k = 'test-' + t.id;
        parts[k] = { name: t.name, group: t.domain, note: 'Skill relative to the trivial baseline.' };
        metrics[k] = v.skill;
        // The site and README use the comparable specialist lists. The older CSV position
        // covers all 54 tasks, including six without a comparable list. Never mix those scales.
        for (const [suffix, n, spec] of [
          ['native', v.score, { name: t.name + ', ' + t.metric, unit: 'score', better: t.higher ? 'higher' : 'lower' }],
          ['nativeLow', v.lo, { name: t.name + ' native lower bound', unit: 'score' }],
          ['nativeHigh', v.hi, { name: t.name + ' native upper bound', unit: 'score' }],
          ['skillLow', v.slo, { name: t.name + ' skill lower bound', unit: 'score' }],
          ['skillHigh', v.shi, { name: t.name + ' skill upper bound', unit: 'score' }],
          ['position', v.position, { name: t.name + ' position', unit: 'score', better: 'higher', note: 'One matches the strongest comparable specialist.' }],
          ['matched', v.n_outranked, { name: t.name + ' specialists matched or beaten', unit: 'count', better: 'higher', note: 'Out of ' + t.spec_n_published + ' published specialist scores.' }],
          ['units', units, { name: t.name + ' evaluation units', unit: 'count' }],
          ['answered', answered, { name: t.name + ' answers', unit: 'count' }],
          ['parsed', parsed, { name: t.name + ' parsed answers', unit: 'count' }],
          ['unparseable', v.unparseable, { name: t.name + ' unparseable responses', unit: 'count', better: 'lower' }],
          ['above', v.lo == null ? null : Number(v.above), { name: t.name + ' above baseline', unit: 'count', note: 'One if the interval lies above baseline.' }],
          ['exact', v.lo == null ? null : Number(v.exact), { name: t.name + ' exact interval', unit: 'count', note: 'One for an exact interval.' }],
        ] as const) {
          if (n == null) continue;
          const key = k + '-' + suffix;
          metrics[key] = n;
          measures[key] = spec;
        }
        // The published paired estimate may differ from subtracting the two displayed
        // sample scores. It refers only to this task and never changes the headline.
        if (!t.paired_specialist.length) continue;
        const [p, duplicate] = t.paired_specialist.filter(x => x.model === id);
        if (!p || duplicate || p.test !== t.id || !p.specialist || value(p.units) !== units ||
            Math.abs(value(p.model_on_sample) - v.score) > 0.000051)
          throw new Error('RawSci-Bench paired sample mismatch');
        const diff = value(p.model_minus_spec_better_pos), lo = value(p.lo), hi = value(p.hi);
        if (diff < lo || diff > hi || p.verdict !== (lo > 0 ? 'better' : hi < 0 ? 'worse' : 'no difference'))
          throw new Error('Invalid RawSci-Bench paired interval');
        const label = t.name + ' vs ' + p.specialist;
        for (const [suffix, name, n] of [
          ['specialist', 'specialist on the same units', value(p.specialist_on_sample)],
          ['published', 'specialist on its published split', value(p.published_full_split)],
          ['paired', 'paired difference', diff],
          ['pairedLow', 'paired difference lower 95% bound', lo],
          ['pairedHigh', 'paired difference upper 95% bound', hi],
        ] as const) {
          const tag = k + '-' + suffix;
          metrics[tag] = n;
          measures[tag] = { name: label + ', ' + name, unit: 'score',
            ...(suffix === 'paired' ? { better: 'higher', note: 'The published paired estimate is positive when the model does better.' } : {}) };
        }
      }
      if (!Object.values(metrics).every(Number.isFinite)) throw new Error('Invalid RawSci-Bench value');
      // This edition was first imported as a live board. Preserve its stored
      // precision after the source checks above, even on a fixed-report sync.
      const row = { model: guardFrontierSnapshot(label), setting: 'Single turn, no tools or fine-tuning', score, metrics };
      return { ...row, metrics: scoreValues(row, false).metrics };
    });
    board.parts = parts;
    board.stats = measures;
    return checkedRows(rows, 4, 'RawSci-Bench');
  },
};
export default board;
