// Both ExtractBench feeds currently use plain CSV. Reject a changed dialect before
// parseCsv can collapse duplicate headers, pad short records or drop extra cells.
import { createHash } from 'node:crypto';
import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import history from './extractbench-pro-history.json' with { type: 'json' };

type Row = Record<string, string>;
type Parser = (csv: string) => Row[];
const identity = ['Provider', 'Category', 'Pipeline', 'Reasoning', 'include_in_rankings'];
const costs = ['Cost_Per_Page', 'Grounding_Added_Cost_Per_Page', 'Confidence_Added_Cost_Per_Page'];
const grounding = ['Word_Grounding', 'Page_Grounding'];
const confidence = ['Confidence_Coverage', 'Confidence_AUGRC'];
const quality = ['Perfect_Documents', 'Value_F1', ...grounding, 'Value_Precision', 'Value_Recall'];
const sizes = ['Short', 'Medium', 'Long'];
const bySize = (prefix: string) => sizes.map(size => prefix + '_' + size);
const primary = ['Overall', ...sizes, ...bySize('P'), ...bySize('R'), ...grounding, ...grounding.flatMap(bySize)];
const optional = [...costs, ...confidence, ...bySize('Cost'), ...bySize('Latency_S_Per_Doc'), ...bySize('Confidence_AUGRC')];
const allTimed = ['30m', '3h'].flatMap(w => [...quality, ...confidence].map(k => k + '@' + w));
const timed = ['Challenge', 'Documents', 'Grounding_Documents', ...costs, 'Latency_S_Per_Doc', ...allTimed];

function check(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error('ExtractBench: ' + reason);
}

function feed(body: string, parse: Parser, columns: string[]): Row[] {
  const clean = body.replace(/^\uFEFF/, '').replace(/\r?\n$/, '');
  const [header, ...lines] = clean.split(/\r?\n/);
  const keys = header.split(',');
  const expected = new Set([...identity, ...columns]);
  check(keys.length === expected.size && new Set(keys).size === keys.length && keys.every(k => expected.has(k)), 'changed columns');
  check(!clean.includes('"') && lines.length && lines.every(line => line.split(',').length === keys.length), 'CSV shape');
  const records = parse(clean);
  check(records.length === lines.length, 'lost CSV record');
  for (const r of records) {
    check(['Provider', 'Category', 'Pipeline'].every(k => r[k].trim()) && identity.every(k => r[k] === r[k].trim()), 'missing or ambiguous identity');
    check(['true', 'false'].includes(r.include_in_rankings), 'invalid ranking flag');
  }
  return records;
}

function number(r: Row, key: string): number {
  const value = Number(r[key]);
  const limit = key.startsWith('Cost_') || key.includes('_Cost_') || key.startsWith('Latency_') ? Infinity :
    key.startsWith('Confidence_AUGRC') ? 1 : 100;
  check(/^\d+(?:\.\d+)?$/.test(r[key]) && Number.isFinite(value) && value <= limit, 'bad ' + key);
  return value;
}

function unique(rows: LeaderboardRow[], min: number) {
  check(rows.length >= min, 'expected at least ' + min + ' ranked systems, got ' + rows.length);
  const keys = rows.map(r => JSON.stringify([r.model, r.harness, r.setting]));
  check(keys.length === new Set(keys).size && rows.every(r => r.model.trim()), 'duplicate or empty system');
  return rows;
}

export function standardRows(body: string, parse: Parser): LeaderboardRow[] {
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const r of feed(body, parse, [...primary, ...optional])) {
    const key = JSON.stringify([r.Provider, r.Pipeline, r.Reasoning]);
    check(!seen.has(key), 'duplicate standard row');
    seen.add(key);
    if (r.include_in_rankings === 'false') continue;
    const agent = r.Provider.match(/^(Claude Code|Codex) \(([^)]+)\)$/);
    const model = agent ? (agent[1] === 'Claude Code' ? 'Claude ' : '') + agent[2] : r.Provider;
    const metrics: Record<string, number> = {};
    for (const k of [...primary.slice(1), ...optional]) {
      if (primary.includes(k) || r[k] !== '') metrics[k] = number(r, k);
    }
    rows.push({ model, score: number(r, 'Overall'), harness: agent?.[1] ?? r.Pipeline, setting: r.Reasoning || undefined, metrics });
  }
  // The Kaggle adapter can otherwise hide an empty official board.
  return unique(rows, 65);
}

export function checkKaggle(rows: LeaderboardRow[]): LeaderboardRow[] {
  const secondary = rows.filter(r => r.source === 'kaggle');
  check(rows.filter(r => !r.source).length >= 65, 'incomplete official rows');
  check(secondary.length >= 25 && secondary.every(r => r.model.trim() && Number.isFinite(r.score) && r.score >= 0 && r.score <= 100), 'incomplete Kaggle runs');
  // Older official snapshots can have more entries. The publisher retired
  // three prior PageIndex configurations and a Gemini run in this release.
  const official = rows.filter(r => !r.source);
  check(official.some(r => r.model === 'PageIndex Page Extract 2' && r.harness === 'pageindex_page_extract_2') &&
    !official.some(r => ['pageindex_extract_max', 'pageindex_extract_pro', 'pageindex_extract_standard',
      'gemini_3_5_flash_extract_oneshot_structured_output_file'].includes(r.harness ?? '')), 'stale official ranking');
  // A different entry does not replace the December 12 run in our saved results.
  check(secondary.some(r => r.model.toLowerCase().replace(/[^a-z0-9]+/g, '-') === 'gpt-6-3-astra' &&
    (r.date ?? '') >= '2026-12-12'), 'missing December Kaggle run');
  const seen = secondary.map(r => JSON.stringify([r.model, r.setting, r.harness, r.date]));
  check(new Set(seen).size === seen.length, 'duplicate Kaggle run');
  return rows;
}

// Documents and documents with grounding annotations in the authors' six disjoint challenges.
const counts: Record<string, [number, number]> = {
  all: [100, 81], interpretation_rules: [22, 22], custom_terminology: [14, 14],
  conditional_aggregation: [12, 9], relational_diagrams: [20, 19], charts_and_maps: [25, 10], long_single_pages: [7, 7],
};
const challenges = Object.keys(counts).filter(k => k !== 'all');
function nameOf(r: Row) {
  const model = r.Provider.replace(/^Claude Code /, 'Claude ').replace(/^Codex /, '');
  const ending = model.match(/ (Low|Medium|High)$/i);
  return ending && ending[1].toLowerCase() === r.Reasoning.toLowerCase() ? model.slice(0, -ending[0].length) : model;
}

function perfect(r: Row, window: string) {
  const percentage = number(r, 'Perfect_Documents@' + window);
  const docs = counts[r.Challenge][0];
  const perfect = Math.round(percentage * docs / 100);
  check(Math.abs(percentage - 100 * perfect / docs) <= 0.005001, 'invalid perfect document count');
  return perfect;
}

// https://github.com/run-llama/ExtractBench/pull/268
// The publisher added Mistral 5 Flash and Nano. Blank grounding costs
// mean unavailable or unpriced. Zero means included (docs/extractbench.md).
const mistralPro = '65cf3035cb769f92cb934fe48258755139d3c59e2c2e45a82aac268546d7c645';
// This release adds seven Hy4 records to the Mistral release. The
// authors leave the overall and charts_and_maps base costs unreported.
const codeBuddyPro = '64691558a295fecc00df596385083037eb304b4133967c32caf679f1614f83b1';
const digest = (body: string) => createHash('sha256').update(body).digest('hex');

export function proRows(body: string, parse: Parser): LeaderboardRow[] {
  const hash = digest(body);
  const reviewedBlanks = hash === mistralPro || hash === codeBuddyPro;
  const groups = new Map<string, Map<string, Row>>();
  for (const r of feed(body, parse, timed)) {
    const key = JSON.stringify([r.Provider, r.Category, r.Pipeline, r.Reasoning]);
    const group = groups.get(key) ?? new Map<string, Row>();
    check(Object.hasOwn(counts, r.Challenge) && !group.has(r.Challenge), 'unknown or duplicate challenge');
    group.set(r.Challenge, r);
    groups.set(key, group);
  }
  const rows: LeaderboardRow[] = [];
  for (const group of groups.values()) {
    const r = group.get('all');
    check(r && [...group.values()].every(part => part.include_in_rankings === r.include_in_rankings), 'missing all or mixed ranking flags');
    if (r.include_in_rankings === 'false') continue;
    check(group.size === challenges.length + 1, 'incomplete Pro challenges');
    for (const part of group.values()) {
      const [total, annotated] = counts[part.Challenge];
      check(number(part, 'Documents') === total && number(part, 'Grounding_Documents') === annotated, 'changed Pro scope');
      for (const k of quality) for (const w of ['30m', '3h']) number(part, k + '@' + w);
      check(perfect(part, '30m') <= perfect(part, '3h'), 'reversed completion windows');
      for (const w of ['30m', '3h']) {
        const [coverage, risk] = confidence.map(k => part[k + '@' + w]);
        check((coverage === '') === (risk === ''), 'incomplete confidence pair');
        if (coverage !== '') for (const k of confidence) number(part, k + '@' + w);
      }
      for (const k of [...costs, 'Latency_S_Per_Doc']) {
        if (k === 'Cost_Per_Page' && part[k] === '' && hash === codeBuddyPro &&
            part.Pipeline === 'codebuddy_extract_hy4_evidence' && ['all', 'charts_and_maps'].includes(part.Challenge)) continue;
        if (k === 'Grounding_Added_Cost_Per_Page' && part[k] === '' && reviewedBlanks) continue;
        if (k === 'Cost_Per_Page' || k === 'Grounding_Added_Cost_Per_Page' || part[k] !== '') number(part, k);
      }
    }
    const metrics: Record<string, number> = {};
    for (const k of ['Documents', 'Grounding_Documents', ...costs, 'Latency_S_Per_Doc']) {
      if (r[k] !== '') metrics[k] = number(r, k);
    }
    // The authors designate @30m as official. @3h is another finite window.
    // Historical *_No_Time_Limit columns have no equivalent in this schema.
    for (const w of ['30m', '3h']) {
      const suffix = w === '30m' ? '' : '_3h';
      const total = challenges.reduce((n, ch) => n + perfect(group.get(ch)!, w), 0);
      check(total === perfect(r, w), 'inconsistent Pro total');
      for (const k of [...quality, ...confidence]) {
        if (k === 'Perfect_Documents' && !suffix) continue;
        const field = k + '@' + w;
        if (r[field] !== '') metrics[k + suffix] = number(r, field);
      }
      for (const ch of challenges) metrics[ch + suffix] = number(group.get(ch)!, 'Perfect_Documents@' + w);
    }
    rows.push({ model: nameOf(r), harness: r.Pipeline, setting: r.Reasoning || undefined, score: number(r, 'Perfect_Documents@30m'), metrics });
  }
  return unique(rows, 21);
}

export const proStats: Record<string, BoardStat> = {
  Documents: { name: 'Document count', unit: 'count' },
  Grounding_Documents: { name: 'Grounding document count', unit: 'count' },
  Cost_Per_Page: { name: 'Cost per page', unit: 'usd', better: 'lower' },
  Grounding_Added_Cost_Per_Page: { name: 'Added cost per page for grounding', unit: 'usd', better: 'lower' },
  Confidence_Added_Cost_Per_Page: { name: 'Added cost per page for confidence', unit: 'usd', better: 'lower' },
  Latency_S_Per_Doc: { name: 'Latency per document', unit: 'seconds', better: 'lower' },
};
const names: Record<string, string> = {
  Perfect_Documents: 'Perfect documents', Value_F1: 'Value F1', Value_Precision: 'Value precision', Value_Recall: 'Value recall',
  Word_Grounding: 'Word grounding', Page_Grounding: 'Page grounding', Confidence_Coverage: 'Confidence coverage', Confidence_AUGRC: 'Confidence AUGRC',
};
for (const [k, label] of Object.entries(names)) {
  for (const hours of [false, true]) {
    if (!hours && k === 'Perfect_Documents') continue;
    const risk = k === 'Confidence_AUGRC';
    proStats[k + (hours ? '_3h' : '')] = {
      name: label + (hours ? ' at 3 hours' : ' at 30 minutes'), unit: risk ? 'score' : '%', better: risk ? 'lower' : 'higher',
    };
  }
}
for (const ch of challenges) {
  proStats[ch + '_3h'] = { name: 'Perfect documents at 3 hours, ' + ch.replaceAll('_', ' '), unit: '%', better: 'higher' };
}

// The former results stay in a dated, non-ranking table. Require all reviewed
// systems and comparable fields on the live board. A same-size swap also fails.
export function reviewedProRows(body: string, parse: Parser): LeaderboardRow[] {
  const rows = proRows(body, parse);
  check(history.rows.length === 19, 'incomplete Pro history');
  // On December 18 the publisher withdrew Pi for failing the isolation requirement.
  // https://github.com/run-llama/ExtractBench/pull/265
  // Accept only the reviewed post-withdrawal snapshots. The earlier timed results
  // remain in the separate dated table, including the original CodeBuddy run.
  const hash = digest(body);
  const revised = hash === codeBuddyPro || hash === mistralPro || hash === '652fe071bb07d504160dd591a63a6bfbb18c938a8b0dedd6c9ef8c6b950f0d54';
  if (revised) {
    check(!rows.some(r => r.harness === 'pi_extract_hy4_vision_evidence') &&
      rows.some(r => r.model === 'PageIndex Page Extract 2 Pro' && r.harness === 'pageindex_page_extract_2_pro' &&
        r.setting === undefined && r.score === 74), 'withdrawn Pi or missing PageIndex Pro');
  }
  for (const prior of history.rows) {
    if (revised && prior.model === 'Pi (Tencent Hy4)' && prior.harness === 'pi_extract_hy4_vision_evidence' &&
        prior.setting === 'high') continue;
    const row = rows.find(r => r.model === prior.model && r.harness === prior.harness && r.setting === prior.setting);
    check(row, 'missing reviewed Pro system ' + prior.provider);
    for (const k of Object.keys(prior.metrics)) {
      if (!k.endsWith('_No_Time_Limit')) check(row.metrics?.[k] !== undefined, 'lost Pro measurement ' + k);
    }
  }
  for (const mode of ['Balanced', 'Fast']) {
    check(rows.some(r => r.model === 'Datalab ' + mode && r.harness === 'datalab_extract_' + mode.toLowerCase() &&
      !r.setting), 'missing new Pro system Datalab ' + mode);
  }
  for (const [k, min] of Object.entries({
    Confidence_Added_Cost_Per_Page: 9, Confidence_Coverage: 7, Confidence_Coverage_3h: 7, Latency_S_Per_Doc: 15,
  })) {
    check(rows.filter(r => r.metrics?.[k] !== undefined).length >= min, 'incomplete Pro ' + k);
  }
  return rows;
}
