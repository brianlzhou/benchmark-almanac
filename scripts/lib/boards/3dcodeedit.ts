import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { exactPaperGrid } from './exact-paper-grid.ts';
import { grid, paperTables } from './arxiv-span-tables.ts';

export const feed = 'https://arxiv.org/html/2610.38231v2';
export const parts = {
  G1: { name: 'Parameter', group: 'Geometric' },
  G2: { name: 'Component', group: 'Geometric' },
  G3: { name: 'Multi-component', group: 'Geometric' },
  G4: { name: 'Structural', group: 'Geometric' },
  S: { name: 'Style', group: 'Open-ended' },
  C: { name: 'Composition', group: 'Open-ended' },
};
const rates = [...Object.keys(parts), 'All', 'Exec.'];

function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Review 3DCodeEdit ' + what);
}

function body(g: string[][], header: string[], count: number, at = 0) {
  check(g.length === count + at + 1 && JSON.stringify(g[at]) === JSON.stringify(header) &&
    g.every(row => row.length === header.length), header.join(' ') + ' table');
  return g.slice(at + 1);
}

function decimal(cell: string, max = 100) {
  check(/^\d{1,3}\.\d$/.test(cell) && Number(cell) <= max, 'published decimal');
  return Number(cell);
}

function editRates(cells: string[]) {
  const values = cells.map(x => decimal(x));
  check(values.length === 8 && values[6] <= values[7], 'all-pass and execution rates');
  return values;
}

// Appendix G adds five Qwen3.5 editors to the same single-shot experiment.
// Table 3 alone names the weight groups. Both tables end with a cross-model average.
export function codeEditRows(article: string): LeaderboardRow[] {
  const main = body(exactPaperGrid(article, 'S3.T3'),
    ['', 'Model', 'Geometric', 'G1', 'G2', 'G3', 'G4', 'Open-ended', 'S', 'C', 'All', 'Exec.'], 18);
  const all = body(exactPaperGrid(article, 'A7.T12'), ['Model', ...rates], 23, 1);
  check(main.pop()?.[1] === 'Average' && all.pop()?.[0] === 'Average', 'model averages');
  const common = new Map<string, { open: boolean; cells: string[] }>();
  for (const [i, [group, model, g, g1, g2, g3, g4, o, s, c, pass, exec]] of main.entries()) {
    check(!g && !o && group === (i < 9 ? 'Proprietary' : 'Open-weight') && model && !common.has(model), 'Table 3 groups');
    common.set(model, { open: i >= 9, cells: [g1, g2, g3, g4, s, c, pass, exec] });
  }
  const extra = new Set(['Qwen3.5-27B', 'Qwen3.5-35B-A3B', 'Qwen3.5-9B', 'Qwen3.5-4B', 'Qwen3.5-2B']);
  const figure = article.split('<figure id="A7.T12"')[1].split('</figure>')[0];
  const ids = [...figure.matchAll(/<tr id="([^"]+)"/g)].map(m => m[1]);
  check(ids.length === 25 && ids.every((id, i) => id === 'A7.T12.2.' + (i + 1)), 'Table 12 row links');
  return all.map(([model, ...cells], i) => {
    const other = common.get(model);
    check(other ? common.delete(model) && other.cells.every((x, j) => x === cells[j]) : extra.delete(model), 'Tables 3 and 12');
    const [G1, G2, G3, G4, S, C, score, exec] = editRates(cells);
    return {
      model, score, metrics: { G1, G2, G3, G4, S, C, exec }, link: feed + '#' + ids[i + 2],
      setting: 'Single shot, medium effort or equivalent', trials: 1, ...(other && { open: other.open }),
    };
  });
}

const score = (name: string, definition: string): MeasureColumn => ({ name, definition, kind: 'score', unit: '%', better: 'higher' });
const stat = (name: string, definition: string, unit = '%'): MeasureColumn => ({ name, definition, kind: 'stat', unit, better: null });
const subset = 'The authors sampled 13 programs for 312 tasks, with 52 tasks per edit type.';
const editing = [
  ...Object.entries(parts).map(([k, p]) => score(k + ' · ' + p.name, 'All-pass rate on the 52 ' + p.name.toLowerCase() + ' edits.')),
  score('All', 'Share of 312 edits that ran, rendered and passed every scored checklist item.'),
  stat('Execution', 'Share of 312 edits that ran and rendered.'),
];
const feedback = ['Code', 'Render', 'P/F', 'Full', 'Self-rev.'];
const methods = [
  ['Code self-check', 'The editor rereads the code.'],
  ['Render self-check', 'The editor also checks the renders.'],
  ['Reviewer verdicts', 'A second model reports which requirements passed.'],
  ['Reviewer advice', 'A second model also explains the discrepancies.'],
  ['Self-review', 'The same model gives advice in a separate conversation.'],
];
const stages = ['Instruction', 'Program', 'Code', 'Geometry', 'Visibility'];
const thinking = (model: string) => model === 'Gemini 2.5 Flash' ? '8,192 thinking tokens' :
  /^Claude (?:Sonnet 4|(?:Sonnet|Opus|Haiku) 4\.5)$/.test(model) ? '40k thinking tokens' : 'Medium effort or equivalent';

function coefficient(cell: string) {
  check(/^0\.\d{2}$/.test(cell), 'agreement coefficient');
  return Number(cell);
}

export function codeEditTables(article: string, full: LeaderboardRow[],
  resolve: (name: string) => string | undefined, retrieved: string): MeasureTable[] {
  const results: MeasureTable[] = [];
  const read = (anchor: string) => exactPaperGrid(article, anchor);
  const table = (anchor: string, key: string, title: string, condition: string, note: string, columns: MeasureColumn[], rows: MeasureRow[]) => {
    results.push({ key, title, source: feed + '#' + anchor, locator: 'Wang et al., Table ' + anchor.split('.T')[1],
      retrieved, condition, note, columns, rows });
  };

  // Table 14 dates the June release. The unqualified name resolves to a later snapshot.
  const entry = (label: string, setting: string, values: MeasureRow['values']): MeasureRow => {
    const model = resolve(label === 'Gemini 2.5 Flash' ? 'Gemini 2.5 Flash (Jun 2025)' : label);
    if (label === 'Gemini 2.5 Flash') check(model === 'gemini-2-5-flash-jun-2025', 'Gemini release');
    return { label, ...(model && { model }), setting, values };
  };

  const timeline = new Map<string, number[]>();
  const sweep = new Map<string, number>();
  const fullNames = new Set(full.map(row => row.model));
  table('A7.T14', 'timeline', 'Single-shot timeline on 312 tasks', subset,
    'The release dates and families follow Table 14. Approximate dates carry a label. Table 12 covers all 2,592 tasks.',
    editing, body(read('A7.T14'), ['Model', 'Released', 'Family', ...rates], 44).map(([name, date, family, ...cells]) => {
      const label = name.replace(/ ∗$/, '');
      check(label && !timeline.has(label) && family && /^\d{4}-\d\d-\d\d( †)?$/.test(date) &&
        (label !== name) === fullNames.has(label), 'timeline identity');
      if (label === 'Gemini 2.5 Flash') check(date === '2025-06-17', 'Gemini date');
      const values = editRates(cells);
      timeline.set(label, values);
      sweep.set(label, values[6]);
      const setting = [family, 'Released ' + date.replace(' †', ' (approximate)'), thinking(label)];
      if (label !== name) setting.push('Also in Table 12');
      return entry(label, setting.join(' · '), values);
    }));
  check([...fullNames].every(label => timeline.has(label)), 'timeline coverage');

  let editor = '';
  table('A7.T13', 'effort', 'Reasoning effort on 312 tasks', subset,
    'The six Table 12 editors use their original 64k output limit at medium effort. Other runs use provider limits. Output includes reasoning.',
    [...editing, stat('Mean output', 'Mean output per task, including reasoning.', 'thousand tokens')],
    body(read('A7.T13'), ['Model', 'Effort', ...rates, 'Tokens'], 41).map(([name, effort, ...cells]) => {
      if (name) editor = name;
      const base = timeline.get(editor);
      check(base && /^(none|low|medium|high|xhigh|max)$/.test(effort), 'effort configuration');
      const tokens = decimal(cells.pop()!);
      const values = editRates(cells);
      if (effort === 'medium') check(base.every((x, i) => x === values[i]), 'medium effort and timeline');
      else sweep.set(editor + ' (' + effort + ')', values[6]);
      return entry(editor, 'Reasoning effort · ' + effort, [...values, tokens]);
    }));
  check(sweep.size === 76, 'effort coverage');

  // Table 17 has two side-by-side panels, each with the same header.
  const panels = article.split('<figure id="A8.T17"');
  check(panels.length === 2 && panels[1].includes('</figure>'), 'failure profiles');
  const grids = paperTables(panels[1].split('</figure>')[0]);
  check(grids.length === 2, 'failure panels');
  table('A8.T17', 'failures', 'Failure stages on 312 tasks', subset,
    'Each share uses failures with an assigned stage as its denominator. The earliest divergence determines the stage. Rounding can change the sum.',
    [stat('Pass', 'All-pass rate out of 312 tasks.'), ...stages.map(s => stat(s, 'Share of classified failures first attributed to ' + s.toLowerCase() + '.')),
      stat('Crashes', 'Tasks where the edited program crashed, out of 312.', 'count')],
    grids.flatMap(g => body(grid(g), ['Configuration', 'Pass', 'I', 'P', 'K', 'G', 'O', 'Crash'], 38)).map(([name, pass, ...cells]) => {
      const crash = cells.pop()!;
      const value = sweep.get(name);
      check(value !== undefined && pass === value.toFixed(1) + '%' && /^\d+$/.test(crash) && Number(crash) <= 312, 'failure denominator');
      sweep.delete(name);
      const shares = cells.map(cell => {
        check(/^\d{1,3}%$/.test(cell) && parseInt(cell, 10) <= 100, 'failure stage');
        return parseInt(cell, 10);
      });
      const label = name.split(' (')[0];
      return entry(label, name === label ? thinking(label) : 'Reasoning effort · ' + name.slice(label.length + 2, -1),
        [value, ...shares, Number(crash)]);
    }));

  const revision = 'The authors allow up to eight revisions on each of 312 tasks. Only image-capable editors can check renders directly.';
  const reviewers = 'GPT-6-luna reviews the other editors. GPT-6.1-sol reviews GPT-6-luna. Text-only editors review their own code during self-review.';
  const editors: string[] = [];
  for (const rounds of [false, true]) {
    const header = ['Editor', ...(rounds ? [] : ['T0']), ...feedback];
    const anchor = rounds ? 'A6.T10' : 'S4.T5';
    const rows = body(read(anchor), header, 8, 1).map(([name, ...cells], i) => {
      // Appendix C lists one Qwen3-VL editor. Check its abbreviated Table 5 label and single-shot score.
      const label = name === 'Qwen3-VL-235B' ? 'Qwen3-VL-235B-A22B' : name;
      if (rounds) check(editors[i] === label, 'revision editors');
      else {
        check(timeline.get(label)?.[6] === decimal(cells[0]), 'multi-turn baseline');
        editors.push(label);
      }
      return entry(label, 'Medium effort or equivalent', cells.map((cell, j) => {
        const missing = (label === 'gpt-oss-120b' || label === 'Qwen3-Coder-Next') && header[j + 1] === 'Render';
        check((cell === '–') === missing, 'render availability');
        return missing ? null : decimal(cell, rounds ? 8 : 100);
      }));
    });
    if (rounds) table(anchor, 'revisions', 'Mean revisions on 312 tasks', revision, reviewers,
      methods.map(([name, note]) => stat(name, 'Mean revisions per task. ' + note, 'rounds')), rows);
    else table(anchor, 'feedback', 'All-pass rates with feedback on 312 tasks', revision, reviewers,
      [score('Single shot', 'One attempt without feedback.'), ...methods.map(([name, note]) => score(name, note))], rows);
  }

  const codex = body(read('A6.T11'), ['Setting', 'Luna', 'Sol'], 5);
  const options = ['Single-shot edit', 'Single-shot edit, best effort', 'Codex harness', 'Codex harness + self-review', 'Multi-turn editing (self-review)'];
  check(options.every((v, i) => codex[i][0] === v), 'Codex controls');
  table('A6.T11', 'codex', 'Codex CLI and controls on 312 tasks',
    'Codex CLI uses medium effort, up to nine renders and 90 minutes per turn. Self-review allows eight revision rounds.',
    'All columns report all-pass rates. Only the two Codex CLI columns use the harness.',
    [score('Single shot', 'Medium effort.'), score('Best effort', 'Max for Luna and xhigh for Sol.'),
      score('Codex CLI', 'The agent decides when to stop.'), score('Codex CLI with self-review', 'The model reviews the renders and may resume the agent.'),
      score('Self-review', 'Multi-turn editing without the agent.')],
    ['GPT-6-luna', 'GPT-6.1-sol'].map((label, i) => ({ ...entry(label, 'Table 11 controls and agent runs', codex.map(r => decimal(r[i + 1]))),
      harnessId: 'codex', harnessMeasures: ['Codex CLI', 'Codex CLI with self-review'] })));

  const agreement = (cells: string[]) => cells.map((x, i) => i % 2 ? coefficient(x) : decimal(x));
  const pair = (prefix: string) => [stat(prefix + ' accuracy', 'Percentage of 210 verdicts matching human labels.'),
    stat(prefix + ' κ', 'Cohen’s kappa against human labels.', 'coefficient')];
  const verifier = 'These models judge 210 checklist items from the analysis subset against human labels. These results measure verifier agreement.';
  table('A5.T8', 'verifier-inputs', 'Verifier inputs on 210 checklist items', verifier,
    'Gemini 3.8 Flash averages five calls for renders and three for the other inputs. Other models use one call. GPT-6-astra uses medium effort.',
    ['Renders', 'Code', 'Both'].flatMap(pair),
    body(read('A5.T8'), ['Verifier', 'Acc.', '\\kappa', 'Acc.', '\\kappa', 'Acc.', '\\kappa'], 5, 1)
      .map(([name, ...cells]) => entry(name.split(' (')[0], 'Verifier' + name.slice(name.split(' (')[0].length), agreement(cells))));
  table('A5.T9', 'verifiers', 'Verifier settings on 210 checklist items', verifier,
    'Each call judges one item. The paper averages five calls for Gemini 3.8 Flash. The benchmark uses its high setting.',
    pair('Render'), body(read('A5.T9'), ['Verifier', 'Acc.', '\\kappa'], 22).filter(r => r[0] !== r[1]).map(([name, ...cells]) => {
      const label = name.split(' (')[0];
      return entry(label, 'Verifier' + name.slice(label.length).replace(' ∗', ' · used for scoring'), agreement(cells));
    }));

  // Neither model earns individual credit for the union of their passes.
  const pairLabels = ['Claude Opus 5.5', 'GPT-6.1-sol'];
  table('A7.T15', 'overlap', 'Overlap on the full 2,592 tasks',
    'Each edit type covers 432 tasks. The overall row covers all 2,592 tasks.',
    'Either counts edits solved by at least one model. The correlation compares their task-level outcomes.',
    [...pairLabels.map(name => stat(name, 'All-pass rate for ' + name + '.')), stat('Either', 'Share solved by either model.'),
      stat('Correlation', 'Phi coefficient for the two sets of passes.', 'coefficient')],
    body(read('A7.T15'), ['Type', 'Opus 5.5', 'GPT-6.1-sol', 'Either', '\\phi'], 7).map(([type, a, b, either, phi], i) => {
      const values = [decimal(a), decimal(b), decimal(either), coefficient(phi)];
      check(type === rates[i] && pairLabels.every((name, j) => {
        const row = full.find(r => r.model === name);
        return (type === 'All' ? row?.score : row?.metrics?.[type]) === values[j];
      }), 'full-benchmark agreement');
      return { label: pairLabels.join(' and '), setting: type, values };
    }));
  return results;
}
