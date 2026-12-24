import type { BoardStat, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables, text } from '../html.ts';
import { parseCsv } from '../util.ts';

export const americaReport = 'https://www.micro1.ai/benchmarks/america-val';
const columns = 'model,model_id,trusted_held_out,trusted_public,trusted_full,trusted_full_ci_low,trusted_full_ci_high,rubric_score_held_out,rubric_score_public,rubric_score_full';
const originalModels = new Map([
  ['Gemini 4 Neon', 'google/gemini-4-neon'],
  ['Grok 4.7', 'xai/grok-4.7'],
  ['Claude Fable 5.2', 'anthropic/claude-fable-5-2'],
  ['GPT-6.2 Astra', 'openai/gpt-6.2-astra'],
]);

const areas = { veterans: "Veterans' benefits", passports: 'Passports', aid: 'Federal student aid', medicare: 'Medicare' };
const guidance = {
  eligibility: 'Eligibility or policy rule', form: 'Form, document or evidence', deadline: 'Deadline or timing',
  apply: 'Where or how to apply', nextStep: 'Next step to take', exception: 'Exception or condition',
  fee: 'Fee, penalty or amount', warning: 'Consequence or warning',
};
const failures = {
  belowThreshold: 'Score 75% to 89%', partial: 'Critical point partly covered', omitted: 'Critical point left out',
  lowScore: 'Score under 75%', wrong: 'Critical point wrong',
};
const judges = { gptJudge: 'GPT-5.4', opusJudge: 'Claude Opus 5.5', grokJudge: 'Grok 4.6' };
const variations = { fact: 'One fact changed', spanish: 'Spanish', casual: 'Casual wording' };

export const americaParts = { heldOut: 'Held out (68)', publicSet: 'Public (32)', ...areas };
const rate = (name: string): BoardStat => ({ name, unit: '%', better: 'higher' });
const delta = (name: string): BoardStat => ({ name: name + ' (percentage points)', unit: 'score' });
export const americaStats: Record<string, BoardStat> = {
  rubric: rate('Rubric score'), heldOutRubric: rate('Rubric score, held out'), publicRubric: rate('Rubric score, public'),
  critical: rate('All Critical points'), allThree: rate('Trusted on all three attempts'), any: rate('Trusted at least once'),
  some: { name: 'Trusted on one or two attempts', unit: '%' },
  never: { name: 'Never Trusted', unit: '%', better: 'lower' },
  ...Object.fromEntries(Object.entries(failures).map(([k, label]) => [k, { name: label, unit: '%', better: 'lower' }])),
  ...Object.fromEntries(Object.entries(judges).map(([k, judge]) => [k, rate('Trusted according to ' + judge)])),
  ...Object.fromEntries(Object.entries(guidance).map(([k, label]) => [k, rate('Criteria met · ' + label)])),
  ...Object.fromEntries(Object.entries(variations).map(([k, label]) => [k, delta('Trusted on 25 questions · ' + label)])),
  noSearch: delta('Change in Trusted Answer Rate without search'),
  errorsNoSearch: delta('Change in critical errors without search'),
  finds: { ...rate('Finds the page the expert cites'), note: 'Gemini logs only credited pages. Its retrieval rate is a lower bound.' },
  uses: rate('Makes the point after finding the page'),
  calls: { name: 'Median tool calls per answer', unit: 'count' },
  seconds: { name: 'Median time per answer', unit: 'seconds', better: 'lower' },
};

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('America.val: ' + message);
}

function percent(value: string) {
  check(/^\d+(?:\.\d+)?$/.test(value) && +value <= 100, 'invalid percentage');
  return +value;
}

function points(value: string) {
  check(/^[+-]?\d+\*?$/.test(value), 'invalid percentage-point change');
  const n = Number(value.replace(/\*$/, ''));
  check(Math.abs(n) <= 100, 'change outside range');
  return n;
}

type Entry = LeaderboardRow & { metrics: Record<string, number> };

// The report reorders the models on each tab. Join on the printed label only,
// and require every chart to cover the CSV before replacing the previous read.
export function americaRows(csv: string, html: string): Entry[] {
  check(csv.split(/\r?\n/, 1)[0] === columns, 'changed results file');
  check(html.includes('rel="canonical" href="' + americaReport + '"') && html.includes('100 questions'), 'wrong report');
  const ids = new Set<string>();
  const rows = new Map<string, Entry>();
  for (const r of parseCsv(csv)) {
    const name = r.model;
    check(name && name.trim() === name && !rows.has(name), 'missing or duplicate model');
    check(/^[\w.-]+\/[\w.-]+$/.test(r.model_id) && !ids.has(r.model_id), 'invalid or repeated model ID');
    check(!originalModels.has(name) || originalModels.get(name) === r.model_id, 'model ID changed');
    ids.add(r.model_id);
    const score = percent(r.trusted_full), low = percent(r.trusted_full_ci_low), high = percent(r.trusted_full_ci_high);
    check(low <= score && score <= high && low < high, 'invalid full interval');
    const metrics = {
      heldOut: percent(r.trusted_held_out), publicSet: percent(r.trusted_public),
      rubric: percent(r.rubric_score_full), heldOutRubric: percent(r.rubric_score_held_out), publicRubric: percent(r.rubric_score_public),
    };
    // Use the authors' full score. The split percentages are already rounded.
    check(Math.abs(score - (68 * metrics.heldOut + 32 * metrics.publicSet) / 100) <= 0.100001, 'inconsistent splits');
    check(Math.abs(metrics.rubric - (68 * metrics.heldOutRubric + 32 * metrics.publicRubric) / 100) <= 0.100001, 'inconsistent rubric scores');
    rows.set(name, { model: name, score, low, high, trials: 3, setting: 'High, web search', metrics });
  }
  for (const [name, id] of originalModels) {
    check(rows.has(name) && ids.has(id), 'incomplete results file');
  }
  function get(name: string) {
    const row = rows.get(name);
    check(row, 'unmatched model ' + name);
    return row;
  }
  function record(name: string, key: string, value: number) {
    const metrics = get(name).metrics;
    check(!(key in metrics) && Number.isFinite(value), 'duplicate or invalid ' + key + ' for ' + name);
    metrics[key] = value;
  }

  const tabs = new Map([['Trusted Answer Rate', 'score'], ['All Critical points', 'critical'],
    ['Trusted on all 3', 'allThree'], ['Trusted at least once', 'any'], ['Rubric score', 'rubric']]);
  const seen = new Set<string>();
  for (const block of html.split('<span class="amb-name">').slice(1)) {
    const m = text(block.split('</span>', 1)[0]);
    const tip = block.split('</div>', 1)[0].match(/<span class="amb-info-k">([^<]+):<\/span><span class="amb-info-v">([\d.]+)%<\/span>/);
    check(m.endsWith(' [High]') && tip, 'changed effort or score tab');
    const row = get(m.slice(0, -7)), key = tabs.get(tip[1]), value = percent(tip[2]);
    check(key && !seen.has(row.model + key), 'unknown or repeated tab');
    seen.add(row.model + key);
    if (key === 'score' || key === 'rubric') check((key === 'score' ? row.score : row.metrics.rubric) === value, 'CSV disagrees with report');
    else record(row.model, key, value);
  }
  check(seen.size === rows.size * tabs.size, 'incomplete leaderboard');

  const intervals = new Set<string>();
  for (const match of html.matchAll(/<div class="amb-lab">(<i [^>]*><\/i>[^<]+)<\/div><div class="amb-(stack|plotrow)">([\s\S]*?)<\/div>/g)) {
    const name = text(match[1]);
    const row = get(name);
    const tips = [...match[3].matchAll(/(?:title|data-tip)="([^"]+)"/g)].map(m => m[1]);
    for (const tip of tips) {
      const [label, raw] = tip.split(': ');
      const interval = raw?.match(/^([\d.]+)% \(95% interval ([\d.]+)% to ([\d.]+)%\)$/);
      if (interval) {
        check(label === 'Trusted' && +interval[1] === row.score && +interval[2] === row.low && +interval[3] === row.high, 'interval disagreement');
        check(!intervals.has(name), 'repeated interval');
        intervals.add(name);
      } else if (raw?.endsWith(' points')) {
        check(label === 'Trusted Answer Rate' || label === 'Critical errors', 'unexpected search comparison');
        record(name, label === 'Critical errors' ? 'errorsNoSearch' : 'noSearch', points(raw.slice(0, -7)));
      } else {
        check(raw?.endsWith('%'), 'invalid chart value');
        const value = percent(raw.slice(0, -1));
        const labels: Record<string, string> = { ...failures, ...judges, some: 'Trusted on some', never: 'Never Trusted' };
        const key = Object.keys(labels).find(k => labels[k] === label);
        if (key) record(name, key, value);
        else {
          const expected: Record<string, number> = {
            Trusted: row.score, Majority: row.score, 'Rubric score': row.metrics.rubric,
            'Trusted on all three attempts': row.metrics.allThree,
          };
          check(expected[label] === value, 'unrecognized or conflicting chart value');
        }
      }
    }
  }

  const sections = tables(html).map(t => t.map(line => line.map(c => c.text)));
  function breakdown(label: string, keys: Record<string, string>) {
    const found = sections.filter(t => t[0]?.[0] === label);
    check(found.length === 1, 'missing or repeated ' + label);
    const [head, ...body] = found[0];
    check(head.length === rows.size + 1 && body.length === Object.keys(keys).length, 'incomplete ' + label);
    for (const [key, title] of Object.entries(keys)) {
      const cells = body.find(c => c[0] === title);
      check(cells?.length === head.length, 'missing ' + title);
      for (let i = 1; i < head.length; i++) {
        check(cells[i].endsWith('%'), 'expected percentage for ' + title);
        record(head[i], key, percent(cells[i].slice(0, -1)));
      }
    }
  }
  breakdown('Service area', areas);
  breakdown('Type of guidance', guidance);
  const variants = sections.filter(t => t[0]?.[0] === 'Model');
  check(variants.length === 1 && variants[0].length === rows.size + 1, 'missing robustness results');
  const [head, ...body] = variants[0];
  check(head.join('|') === ['Model', ...Object.values(variations)].join('|'), 'changed question variants');
  for (const cells of body) {
    check(cells.length === head.length, 'incomplete question variants');
    Object.keys(variations).forEach((k, i) => record(cells[0], k, points(cells[i + 1])));
  }

  check(html.includes('Finds the page the expert cites') && html.includes('Makes the point once the page is found'), 'changed retrieval chart');
  for (const m of html.matchAll(/<div class="amb-col amb-([lr])"[^>]*>([\s\S]*?)<\/div>/g)) {
    for (const item of m[2].matchAll(/<span class="amb-nm">([^<]+)<\/span><b>([\d.]+)%<\/b>/g)) {
      record(item[1].trim(), m[1] === 'l' ? 'finds' : 'uses', percent(item[2]));
    }
  }
  // Both tool calls and word counts have bare numbers. Select by the axis label.
  for (const chart of html.split('<div class="amb-pane ').slice(1)) {
    const label = text(chart).match(/(?:Average cost per answer \(USD\)|Median tool calls per answer|Median seconds per answer)/)?.[0];
    if (!label) continue;
    for (const m of chart.matchAll(/data-tip="([^"]+?): (\$?[\d.]+(?: s)?), ([\d.]+)% Trusted"/g)) {
      const row = get(m[1]);
      check(percent(m[3]) === row.score, 'effort chart disagreement');
      if (label.startsWith('Average')) {
        check(/^\$\d+\.\d+$/.test(m[2]) && row.cost === undefined, 'changed cost');
        row.cost = Number(m[2].slice(1));
      } else if (label.includes('calls')) {
        check(/^\d+$/.test(m[2]), 'changed call count');
        record(row.model, 'calls', +m[2]);
      } else {
        check(/^\d+ s$/.test(m[2]), 'changed time');
        record(row.model, 'seconds', Number(m[2].slice(0, -2)));
      }
    }
  }
  for (const row of rows.values()) {
    const m = row.metrics;
    check(intervals.has(row.model) && row.cost !== undefined, 'missing cost or interval');
    for (const k of [...Object.keys(americaParts), ...Object.keys(americaStats)]) check(k in m, 'missing ' + k);
    check(m.allThree <= row.score && row.score <= m.any && row.score <= m.critical, 'inconsistent Trusted rates');
    check(m.any + m.never === 100 && m.allThree + m.some === m.any, 'inconsistent attempt counts');
    check(Math.abs(row.score + Object.keys(failures).reduce((sum, k) => sum + m[k], 0) - 100) < 0.31, 'incomplete outcomes');
  }
  return [...rows.values()];
}
