import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { jsonAt, nextFlight, tables, text } from '../html.ts';

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error(`Taktile: unexpected ${what}`);
}

// Both reports serialize the chart data into React Flight. Keep the entire object together.
// A second chart with the same marker, duplicate keys or lossy JSON needs a fresh review.
function chart<T>(flight: string, marker: string): T {
  const start = flight.indexOf(marker);
  check(start >= 0 && start === flight.lastIndexOf(marker), marker);
  const value = jsonAt<T>(flight, start);
  check(flight.startsWith(JSON.stringify(value), start), 'chart serialization');
  return value;
}

function shape(obj: object, keys: string[]) {
  check(Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj, k)), 'chart fields');
}

function report(html: string, title: string, anchors: string[]) {
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
  check(headings.length === 1 && text(headings[0][1]) === title, 'report title');
  const visible = text(html);
  for (const a of anchors) check(visible.includes(a), `${title} scope: ${a}`);
  return { visible, flight: nextFlight(html) };
}

const claimTitle = 'ClaimsBench: label and paid accuracy';
const weights = 'Both markets is the mean of the German and US scores; Hard and Representative are means of the two markets too. Cost is per claim, the mean of the two markets.';
const claimFields = ['all', 'de', 'us', 'hard', 'rep', 'cost'];
const claimLabels = ['Both markets', 'Germany', 'US', 'Hard', 'Representative', '$ per claim'];
type ClaimEntry = { method: string; group: string; mark: string; cells: Record<string, [number, string]> };
type ClaimChart = {
  rowLabel: string;
  note: string;
  columns: { key: string; label: string; asc?: boolean }[];
  groups: Record<string, string>;
  rows: ClaimEntry[];
};

export function claimsBenchRows(html: string): LeaderboardRow[] {
  const { flight } = report(html, 'ClaimsBench: Evaluating AI Agents for Insurance Claims', [
    'Benchmark · November 2026', '660 German cases', '600 US cases',
    'We tested 21 models against every case with expert instructions.',
    'within 2 cents of the answer key', claimTitle, weights,
  ]);
  const data = chart<ClaimChart>(flight, `{"title":"${claimTitle}"`);
  shape(data, ['title', 'note', 'columns', 'groups', 'highlight', 'rows', 'rowLabel']);
  shape(data.groups, ['open', 'closed']);
  check(flight.split('"rows":').length === 2 && flight.split('"columns":').length === 2, 'ClaimsBench chart count');
  check(data.note === weights && data.rowLabel === 'Model' &&
    data.groups.closed === 'Closed model' && data.groups.open === 'Open-weight model', 'ClaimsBench score definition');
  check(data.columns.length === claimFields.length && data.columns.every((col, i) =>
    col.key === claimFields[i] && col.label === (col.key === 'cost' ? '$$ per claim' : claimLabels[i]) &&
    (col.asc ?? false) === (col.key === 'cost')), 'ClaimsBench chart columns');

  // Section 4 is the only full benchmark. The smaller prompt experiments and pairs use different populations.
  const section = html.match(/<section\b[^>]*\sid="leaderboard"[^>]*>([\s\S]*?)<\/section>/gi) ?? [];
  check(section.length === 1, 'ClaimsBench section');
  const header = ['Model', ...claimLabels.map((label, i) => label + (i === 0 ? ' ↓' : ' ↕'))];
  const grids = tables(section[0]).filter(t => t[0]?.length === header.length && t[0].every((c, i) => c.text === header[i]));
  check(grids.length === 1 && grids[0].length === 22 && data.rows.length === 21, 'ClaimsBench leaderboard coverage');
  const entries = new Map(data.rows.map(r => [r.method, r]));
  const models = new Set<string>();
  let previous = Infinity;
  let rank = 0;
  return grids[0].slice(1).map((cells, i) => {
    const label = /^(\d+) (?:(DS|Qw|Ki|xA|Z) )?(([^()]+) \([^()]+\)) (Closed|Open-weight) model$/.exec(cells[0].text);
    check(label && cells.length === header.length, 'ClaimsBench model row');
    const [, position, icon, method, model, group] = label;
    const entry = entries.get(method);
    check(entry && !models.has(model) && entry.group === (group === 'Closed' ? 'closed' : 'open') &&
      (entry.mark.startsWith('text:') ? entry.mark.slice(5) : undefined) === icon, `ClaimsBench identity for ${model}`);
    shape(entry, ['method', 'group', 'mark', 'cells']);
    models.add(model);
    entries.delete(method);
    check(Object.keys(entry.cells).length === claimFields.length, 'ClaimsBench field count');
    const [score, germany, us, hard, representative, cost] = claimFields.map((key, j) => {
      const pair = entry.cells[key];
      check(Array.isArray(pair) && pair.length === 2, `ClaimsBench ${key} cell`);
      const [value, display] = pair;
      const printed = cells[j + 1].text;
      const money = key === 'cost';
      check(Number.isFinite(value) && (money
        ? value > 0 && /^\$\d+\.\d+$/.test(printed) && Number(printed.slice(1)) === value && display === '$' + printed
        : value >= 0 && value <= 100 && /^\d+\.\d+%$/.test(printed) && Number(printed.slice(0, -1)) === value && display === printed),
        `ClaimsBench ${key} for ${model}`);
      return value;
    });
    if (score < previous) rank = i + 1;
    check(score <= previous && Number(position) === rank, 'ClaimsBench ranking');
    previous = score;
    // The published market scores are rounded independently. Never replace the reported total.
    check(Math.abs(2 * score - germany - us) <= 0.200001, 'ClaimsBench market weighting');
    return { model, setting: 'Expert instructions', score, open: entry.group === 'open', cost,
      metrics: { germany, us, hard, representative } };
  });
}

type SpreadResult = { id: number; reasoningModel: string; docExtractionModel: string; tools: string; matchRate: number };
type SpreadChart = { humanBaseline: number; results: SpreadResult[] };
const reasoners = ['GPT-5.2', 'GPT-5', 'Claude Opus 4.6', 'Claude Sonnet 4.5', 'Claude Haiku 4.5', 'Gemini 3.1 Pro', 'Gemini 2.5 Pro'];
const extractors = ['Gemini 3.1 Pro', 'Gemini 3 Flash', 'Gemini 2.5 Pro', 'Gemini 2.5 Flash'];
const tools = ['All tools', 'No calculator tool'];
const setting = (r: SpreadResult) => `${r.docExtractionModel} for extraction · ${r.tools}`;
const identity = (r: SpreadResult) => JSON.stringify([r.reasoningModel, r.docExtractionModel, r.tools]);

function spreadScores(chart: SpreadChart, baseline: number, first: number, rendered?: string) {
  shape(chart, ['results', 'humanBaseline']);
  check(chart.humanBaseline === baseline && chart.results.length === first + 11, 'FinSpread-Bench coverage');
  const scores = new Map<string, number>();
  for (const [i, r] of chart.results.slice(first).entries()) {
    shape(r, ['id', 'reasoningModel', 'docExtractionModel', 'tools', 'matchRate']);
    // The ids denote positions within each independently sorted chart, never shared configuration ids.
    const choices = [reasoners.indexOf(r.reasoningModel), extractors.indexOf(r.docExtractionModel), tools.indexOf(r.tools)];
    check(r.id === i + 1 && choices.every(q => q >= 0) && choices.filter(q => q > 0).length <= 1 &&
      !scores.has(identity(r)), 'FinSpread-Bench configuration');
    check(Number.isFinite(r.matchRate) && r.matchRate >= 0 && r.matchRate <= 1, 'FinSpread-Bench field match rate');
    // Shift the decimal point without rounding the rate or introducing binary multiplication artifacts.
    const percent = Number(`${r.matchRate}e2`);
    check(Number.isFinite(percent), 'FinSpread-Bench precision');
    if (rendered !== undefined) {
      const label = `${r.reasoningModel} ${setting(r)} ${percent.toFixed(1)} %`;
      check(rendered.split(label).length === 3, 'FinSpread-Bench desktop and mobile values');
    }
    scores.set(identity(r), percent);
  }
  return scores;
}

export function finSpreadRows(html: string): LeaderboardRow[] {
  const { flight, visible } = report(html, 'FinSpread-Bench', [
    'Benchmark · March 2026', '1,312 fields across 84 documents', 'Overall field match rate is the primary metric',
    'Reasoning model ' + reasoners.join(' '), 'Doc extraction model ' + extractors.join(' '), 'Tooling ' + tools.join(' '),
    'one dimension at a time', 'Multi-period spreading Year-to-date spreading',
  ]);
  const full = chart<SpreadChart>(flight, '{"results":[{"id":0,');
  const parts = chart<{ multiPeriod: SpreadChart; ytd: SpreadChart }>(flight, '{"multiPeriod":');
  shape(parts, ['multiPeriod', 'ytd']);
  check(flight.split('"results":').length === 4 && flight.split('"ytd":').length === 2, 'FinSpread-Bench chart count');
  const human = full.results[0];
  shape(human, ['id', 'reasoningModel', 'docExtractionModel', 'tools', 'matchRate']);
  check(human.reasoningModel === 'Human' && human.docExtractionModel === '' && human.tools === '' &&
    human.matchRate === full.humanBaseline, 'FinSpread-Bench human reference');
  const charts = visible.split('Chart Table Model configuration Field match rate ');
  check(charts.length === 3 && charts.slice(1).every(c => c.split(' for extraction · ').length === 23),
    'FinSpread-Bench rendered charts');
  const overall = spreadScores(full, 0.89, 1, charts[1]);
  const multi = spreadScores(parts.multiPeriod, 0.91, 0, charts[2]);
  const ytd = spreadScores(parts.ytd, 0.86, 0);
  return full.results.slice(1).map(r => {
    const key = identity(r);
    const model = r.reasoningModel;
    const extractor = r.docExtractionModel;
    const score = overall.get(key);
    const multiPeriod = multi.get(key);
    const yearToDate = ytd.get(key);
    check(score !== undefined && multiPeriod !== undefined && yearToDate !== undefined, 'FinSpread-Bench chart alignment');
    return { model, setting: setting(r), score, metrics: { multiPeriod, yearToDate },
      ...(model !== extractor ? { models: [model, extractor] } : {}) };
  });
}
