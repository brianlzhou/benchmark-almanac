import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

export const vibricsId = 'vibrics-bench';
export const vibricsSource = 'https://siaaaaaa1.github.io/vibrics-project/assets/paper-data.js';
type RecordFields = Record<string, string>;
type Results = Record<'alignment' | 'refinement' | 'pipelines' | 'composition' | 'sprint', RecordFields[]>;

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Vibrics: review ' + field);
}

export function vibricsNumber(value: string, blank = false): number | null {
  if (blank && value === '') return null;
  check(typeof value === 'string' && /^-?(0|[1-9]\d*)(\.\d{2})?$/.test(value) && Number.isFinite(Number(value)), 'result cell');
  return Number(value);
}

const score = (name: string, definition: string, unit = 'score', better: 'higher' | 'lower' = 'higher'): MeasureColumn =>
  ({ name, definition, unit, kind: 'score', better });
const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, kind: 'stat', better: null });

export function vibricsRefinement(r: RecordFields): MeasureRow {
  const initial = r.method === 'Initial';
  check((r.mean_rank === '') === initial && (r.top1_pct === '') === initial, 'initial video exclusions');
  return { label: r.method, values: [vibricsNumber(r.mean_rank, initial), vibricsNumber(r.top1_pct, initial),
    ...['fulfillment', 'craft', 'utility', 'vbench_subject', 'vbench_background', 'vbench_imaging',
      'videoscore2_alignment', 'videoscore2_visual', 'videoscore2_physical'].map(key => vibricsNumber(r[key]))] };
}

// The site republishes the pipeline matrices. Keep the four paper panels, including the distinction
// between a missing expert rating on the full sample and the ratings on the 120-request subset.
export function checkVibricsPipelines(records: RecordFields[], prior: MeasureTable[]) {
  check(records.length === 50, 'pipeline coverage');
  const identities = new Map([['MiniMax-H3', 'minimax-h3'], ['LTX 2.5', 'ltx-2-5']]);
  for (const [group, subset] of [['annotated', 'annotated_120'], ['full', 'full_240']]) {
    const rows = records.filter(r => r.subset === subset);
    const expert = group === 'annotated';
    check(rows.length === 25 && rows.every(r => (r.human !== '') === expert), 'expert scope');
    for (const panel of ['structured', 'holistic']) {
      const structured = panel === 'structured';
      const names = structured ? ['Fulfillment', 'Craft', 'Utility'] : expert ? ['Holistic', 'Human'] : ['Holistic'];
      const table = prior.find(t => t.key === group + '-' + panel);
      const anchor = structured ? 'A4.T16' : 'A4.T17';
      check(table && table.source === 'https://arxiv.org/html/2612.12662v1#' + anchor &&
        isDeepStrictEqual(table.columns.map(c => c.name), names) && table.rows.length === 25, group + ' paper panel');
      const seen = new Set<MeasureRow>();
      for (const r of rows) {
        const match = table.rows.find(q => q.label === r.generator && q.setting === r.prompt_source);
        check(match && !seen.has(match) && match.model === identities.get(r.generator) &&
          isDeepStrictEqual(match.values, names.map(name => vibricsNumber(r[name.toLowerCase()]))),
          'pipeline identity or scores');
        seen.add(match);
      }
    }
  }
}

function results(page: string, script: string): Results {
  const editions = [...page.matchAll(/https:\/\/arxiv\.org\/(?:abs|pdf)\/([\d.v]+)/g)].map(m => m[1]);
  check(editions.length > 0 && editions.every(id => id === '2612.12662') &&
    ['name="citation_arxiv_id" content="2612.12662"', 'href="https://arxiv.org/abs/2612.12662"', 'src="assets/paper-data.js"', '240 requests, 6,000 videos',
    '120 expert-rated requests', '240 benchmark requests', 'Correlations × 100.', 'Expert ties are excluded.',
    'Prediction ties count as incorrect on strict expert pairs.', 'Tied winners split first-place credit.',
    'Initial videos were excluded from ranking.', 'VBench and VideoScore2 cover all 300 sets.',
    'All 25 videos share one frozen rubric.', 'three sprint videos from Figure 11'].every(s => page.includes(s)), 'edition or protocol');
  // Read only the five published result arrays. The remaining section holds sample requests.
  const start = /^\/\/[^\n]*\nwindow\.VIBRICS_PAPER = /.exec(script)?.[0].length;
  const end = script.indexOf(',\n  "requests":');
  check(start && end > start && script[start] === '{', 'data wrapper');
  const data = script.slice(start, end) + '}';
  // The five arrays also appear at gaohaowen/Vibrics-Bench, revision 8b00a826d3b92817509027827d4052a34b149dd5.
  check(createHash('sha256').update(data).digest('hex') === '5e04ab33806cf9aacee5e836a782bf55c4071ed2caf5e37f8ae9e00b91970a8a',
    'published results');
  const parsed = JSON.parse(data) as Results;
  check(parsed.alignment.length === 12 && parsed.refinement.length === 6 && parsed.composition.length === 33 &&
    parsed.sprint.length === 3, 'coverage');
  return parsed;
}

export function vibricsTables(page: string, script: string, retrieved: string, prior: MeasureTable[]): MeasureTable[] {
  const d = results(page, script);
  checkVibricsPipelines(d.pipelines, prior);
  const tables: MeasureTable[] = [];
  function add(key: string, title: string, locator: string, condition: string, columns: MeasureColumn[], rows: MeasureRow[], note?: string) {
    tables.push({ key, title, source: vibricsSource, locator: 'VIBRICS_PAPER.' + locator, retrieved, condition,
      ...(note ? { note } : {}), columns, rows });
  }
  add('evaluator-agreement', 'Agreement with expert overall ratings', 'alignment · Table 2',
    'Two experts independently rated videos from 120 requests. Ordering accuracy excludes expert ties and counts tied predictions as errors.',
    [score('Kendall', 'Mean Kendall rank correlation with expert ratings, multiplied by 100.', 'τb × 100'),
      score('Spearman', 'Mean Spearman rank correlation with expert ratings, multiplied by 100.', 'ρ × 100'),
      score('Pearson', 'Mean linear correlation with expert ratings, multiplied by 100.', 'r × 100'),
      score('Expert A', 'Ordering accuracy against expert A.', '%'), score('Expert B', 'Ordering accuracy against expert B.', '%'),
      score('Mean', 'Published mean ordering accuracy across experts and requests.', '%')],
    d.alignment.map(r => ({ label: r.evaluator, values: ['kendall_x100', 'spearman_x100', 'pearson_x100',
      'expert_a_order_pct', 'expert_b_order_pct', 'mean_order_pct'].map(k => vibricsNumber(r[k])) })),
    'Human–human compares the two experts, using each as the reference in turn.');
  add('refinement', 'Video refinement methods', 'refinement · Table 4',
    'The study starts from 300 videos across 20 requests. Two experts rank five regenerated videos in each of 120 sets. Tied winners split first-place credit.',
    [score('Mean rank', 'Mean expert rank among the five regenerated videos.', 'rank', 'lower'),
      score('Top-1', 'Share of first-place credit from experts.', '%'),
      score('Fulfillment', 'Request fulfillment on complete matched sets.'),
      score('Craft', 'Production quality on complete matched sets.'),
      score('Utility', 'Published equal-weight utility on complete matched sets.'),
      score('VBench subject', 'Subject consistency across all 300 sets.'),
      score('VBench background', 'Background consistency across all 300 sets.'),
      score('VBench imaging', 'Imaging quality across all 300 sets.'),
      score('VideoScore2 alignment', 'Alignment across all 300 sets.', 'VideoScore2'),
      score('VideoScore2 visual', 'Visual quality across all 300 sets.', 'VideoScore2'),
      score('VideoScore2 physical', 'Physical consistency across all 300 sets.', 'VideoScore2')],
    d.refinement.map(vibricsRefinement),
    'Experts excluded the initial video from their rankings. Vibrics and VBench report scores on a 0–100 scale.');
  add('sprint-example', 'Sprint example with LTX 2.5 and APE', 'sprint · Figure 11 and Appendix F.2',
    'This example concerns one sports advertisement. All three versions missed the requested freeze frame.',
    ['Fulfillment', 'Craft', 'Utility'].map(n => stat(n, n + ' for this example on a 0–100 scale.', 'score')),
    d.sprint.map(r => ({ label: r.method, setting: 'LTX 2.5 · APE',
      values: [r.fulfillment, r.craft, r.utility].map(n => vibricsNumber(n)) })),
    'Only Vibrics-Refine showed the finish line crossing, the full race progression and the requested brand ending.');
  for (const [dimension, name, size] of [['input_type', 'Input types', 8], ['scenario', 'Production scenarios', 15],
    ['action', 'Requested actions', 3], ['attached_media', 'Attached media', 7]] as const) {
    const media = dimension === 'attached_media';
    const records = d.composition.filter(r => r.dimension === dimension);
    check(records.length === size, dimension);
    add('composition-' + dimension.replace('_', '-'), name, 'composition · ' + dimension + ' · Table 9',
      media ? 'The authors count 172 references attached to 148 requests.' : 'Each of the 240 requests belongs to one category in this breakdown.',
      [stat(media ? 'Items' : 'Requests', 'Published count in this category.', 'count'),
        stat('Share', media ? 'Share of all 172 references.' : 'Share of all 240 requests.', '%')],
      records.map(r => ({ label: r.category, values: [vibricsNumber(r.count), vibricsNumber(r.share_pct)] })));
  }
  // An unchanged edition must reproduce all previous site rows and columns before advancing its retrieval date.
  const seeded = prior.filter(t => t.source === vibricsSource || tables.some(s => s.key === t.key));
  if (seeded.length) {
    check(seeded.length === tables.length && tables.every(t => {
      const old = seeded.find(s => s.key === t.key);
      return old && retrieved >= old.retrieved && isDeepStrictEqual({ ...old, retrieved }, t);
    }), 'stored supplementary results');
  }
  return tables;
}
