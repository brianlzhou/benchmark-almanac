import type { MeasureTable } from '../../../src/lib/measure-tables.ts';

// The dated page exports private scores only. The two public tables in the
// authors' release use a different weighting rule and are recorded separately.
export const ocr22Page = 'https://99franklin.github.io/ocrbench_v2/';
export const ocr22Feed = ocr22Page + 'data/leaderboard_data.js';
const english = ['Recognition', 'Referring', 'Spotting', 'Extraction', 'Parsing', 'Calculation', 'Understanding', 'Reasoning'];
const chinese = ['Recognition', 'Extraction', 'Parsing', 'Understanding', 'Reasoning'];

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review OCRBench v2.2 ' + what);
}
function score(value: unknown) {
  check(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100, 'score');
  return value;
}
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function ocr22Tables(script: string, retrieved: string, resolve: (name: string) => string | undefined): MeasureTable[] {
  // Only parse the publisher's JSON assignment. Never execute the page script.
  const assignment = script.match(/^\s*(?:\/\/[^\n]*\n\s*)*window\.OCRBENCH_V22_DATA\s*=\s*(\{[\s\S]*\});\s*$/);
  check(assignment, 'data assignment');
  const data = JSON.parse(assignment[1]);
  const period = data.periods?.['2026.12'];
  const split = period?.splits?.private;
  check(data.benchmarkVersion === 'OCRBench v2.2' && data.scoreDecimals === 1 &&
    data.defaultPeriod === '2026.12' && same(data.periodsOrder, ['2026.12']) &&
    data.defaultSplit === 'private' && same(data.visibleSplits, ['private']) &&
    same(Object.keys(data.periods), ['2026.12']) && same(Object.keys(period?.splits ?? {}), ['private']) &&
    period?.meta?.id === '2026.12' && period.meta.isDefault === true &&
    period.meta.note === 'OCRBench v2.2 (2026.12 Release) — Evaluated with updated hard-sample GT & v2.2 metrics (Qwen3.8-27B LLM-as-a-Judge + Tectonic CDM).' &&
    split?.key === 'private' && split.sampleInfo === '422 hard samples (297 EN + 125 CN)', 'release or split');
  check(same(data.enColumns, english) && same(data.cnColumns, chinese), 'capabilities');
  const byName = new Map<string, string>();
  const byModel = new Set<string>();
  function table(lang: 'en' | 'cn', name: string, size: number, keys: string[]): MeasureTable {
    const records = split[lang];
    check(Array.isArray(records) && records.length >= 14, name + ' coverage');
    const seen = new Set<string>();
    const rows = records.map(r => {
      check(r && !('setting' in r) && !('harness' in r) && !('effort' in r), name + ' setting');
      const label = r.model;
      check(typeof label === 'string' && label.trim() && label === r.displayName && !seen.has(label), name + ' entry');
      seen.add(label);
      const model = resolve(label);
      check(model, 'model identity');
      if (lang === 'en') {
        check(!byModel.has(model), 'repeated model');
        byName.set(label, model);
        byModel.add(model);
      } else check(byName.get(label) === model, 'language pair');
      check(same(Object.keys(r.scores).sort(), [...keys].sort()), 'score columns');
      const values = keys.map(k => {
        // The entire private Chinese Understanding column is blank.
        if (lang === 'cn' && k === 'Understanding') {
          check(r.scores[k] === null, 'Chinese understanding coverage');
          return null;
        }
        return score(r.scores[k]);
      });
      // Check the stated equal weighting, allowing for rounding in the two-decimal feed.
      // Keep the publisher's average and every missing value as supplied.
      const average = score(r.average);
      const present = values.filter((v): v is number => v !== null);
      check(Math.abs(average - present.reduce((a, b) => a + b, 0) / present.length) <= 0.010001, name + ' average');
      return { label, model, values: [average, ...values] };
    });
    check(seen.size === byName.size, 'paired results');
    return {
      key: 'private-' + lang + '-2026-12', title: name + ' · private split',
      source: ocr22Page, locator: 'December 2026, private split, ' + name + ' tasks', retrieved,
      condition: 'The authors weight the ' + size + ' ' + name + ' examples equally within each capability. Each capability then has equal weight.',
      displayDecimals: 1,
      ...(lang === 'cn' ? { note: 'The authors report four private Chinese capabilities. The Understanding column has no published score.' } : {}),
      columns: ['Average', ...keys].map(k => ({ name: k, kind: 'score', better: 'higher', unit: 'score',
        definition: k === 'Average' ? 'Published average across the reported capabilities on a 0–100 scale.'
          : name + ' ' + k.toLowerCase() + ' score on a 0–100 scale.' })),
      rows,
    };
  }
  return [table('en', 'English', 297, english), table('cn', 'Chinese', 125, chinese)];
}
