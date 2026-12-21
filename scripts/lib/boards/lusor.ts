// Lusor, Inc., Lusor on AndroidWorld (2026-11-09), CC BY 4.0.
// Read the published dataset and the immutable results release. The two
// graders saw the same final states. Neither result joins Google's sheet.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { tables } from '../html.ts';
import { parseCsv } from '../util.ts';

const source = 'https://lusor.ai/benchmarks/androidworld';
const commit = '81c5d3f00736fa62386c017ffafd2c928355da75';
const release = 'https://raw.githubusercontent.com/lusor-ai/androidworld/' + commit + '/';
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const stat = (name: string, definition: string, unit: string): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });
const grade = (name: string, grader: string): MeasureColumn[] => [
  { name: name + ' pass@1', definition: 'Success on ' + grader + ' across 116 tasks.', unit: '%', better: 'higher', kind: 'score' },
  stat(name + ' passes', 'Tasks that passed on ' + grader + '.', 'out of 116'),
  stat(name + ' lower bound', 'Lower bound of the 95% Wilson interval on ' + grader + '.', '%'),
  stat(name + ' upper bound', 'Upper bound of the 95% Wilson interval on ' + grader + '.', '%'),
];
function check(ok: unknown, what: string): asserts ok {
  if (!ok) throw new Error('Lusor AndroidWorld changed ' + what);
}

export async function lusorTables(read: (url: string) => Promise<string>, retrieved: string): Promise<MeasureTable[]> {
  const [csv, method, html] = await Promise.all([read(release + 'results.csv'), read(release + 'METHOD.md'), read(source)]);
  check(hash(csv) === 'dee007c631a00e61b342fb7fddfb13b08907c55fa173374f362039a85142bbef' &&
    hash(method) === 'aac9cc307f13ab4d2e904843fe02188ee0558277d9684b45ea1a77117c475eb0', 'release');
  const runs = parseCsv(csv);
  check(runs.length === 116 && new Set(runs.map(r => r.task)).size === 116 &&
    runs.every(r => r.pass_mobilerun_fork_grader === 'true') &&
    isDeepStrictEqual(runs.filter(r => r.pass_google_grader === 'false').map(r => r.task),
      ['AudioRecorderRecordAudioWithFileName', 'ExpenseAddMultipleFromMarkor']) &&
    runs.filter(r => Number(r.device_actions) > Number(r.androidworld_step_budget)).length === 22, 'grader or budget');

  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  check(json, 'dataset metadata');
  const dataset = JSON.parse(json[1])['@graph'].find((e: { '@type': string }) => e['@type'] === 'Dataset');
  check(dataset.url === source && dataset.temporalCoverage === '2026-11-09' &&
    dataset.license === 'https://creativecommons.org/licenses/by/4.0/' &&
    isDeepStrictEqual(dataset.variableMeasured.map((m: { name: string; value: string }) => [m.name, m.value]), [
      ['Tasks passed, Mobilerun’s fork of the grader', '116/116'], ['Success rate, Mobilerun’s fork of the grader', '1.000'],
      ['Tasks passed, Google’s original grader', '114/116'], ['Success rate, Google’s original grader', '0.983'],
      ['Median time per task', '48.2 s'], ['Median model cost per task', '$0.017'], ['Model cost, all 116 tasks', '$2.95'],
    ]), 'dataset identity, terms or aggregates');
  const parsed = tables(html).map(t => t.map(r => r.map(c => c.text)));
  const full = parsed.find(t => t[0]?.[1] === 'Mobilerun’s fork of the grader ↑');
  const time = parsed.find(t => t[0]?.[2] === 'Total, 116 tasks');
  check(full?.[0][2] === 'Google’s original grader ↑' && full[1][0] === 'Lusor Harness DeepSeek V4.1 Flash, low effort' &&
    full[1][1] === '116/116 [96.8, 100]' && full[1][2] === '114/116 ¹ [93.9, 99.5]' &&
    time?.[1][0] === 'Lusor Harness · DeepSeek V4.1 Flash' && time[1][2] === '8,617.8 s', 'intervals or total time');
  const bands = parsed.find(t => t[0]?.[0] === 'Band');
  const apps = parsed.find(t => t[0]?.[0] === 'App');
  check(bands && apps && hash(JSON.stringify([bands, apps])) === '0f6b63c4500c3a81f2a9d889e9375bec7dbcf1f8266e872b060b4f921bc1edd5',
    'timing tables');
  const participant = { label: 'DeepSeek V4.1 Flash', harnessId: 'lusor', productId: 'lusor-cloud' };
  const setting = 'Lusor Harness · production build of November 9, 2026 · low effort';
  const citation = 'Lusor, Inc., Lusor on AndroidWorld, November 9, 2026 (CC BY 4.0). ';
  const comparison = 'Lusor divided its time by the time Mobilerun published for each task. Mobilerun does not specify what its times include.';
  return [{
    key: 'lusor-2026-11-09', title: 'Lusor Harness on the Mobilerun fork', source, retrieved,
    locator: citation + 'Full results, figures 1 and 2 and the linked method.',
    condition: 'Lusor reports one attempt per task at seed 42, with screenshots and the accessibility tree. Three task instructions differed from Google’s. Lusor skipped the step limits and exceeded them on 22 tasks.',
    note: 'Mobilerun’s grader scored the run live. Lusor applied Google’s grader to the same final states. Six skills targeted the test apps. On BrowserMultiply the agent read the page code. These results apply only to the production build.',
    columns: [
      ...grade('Mobilerun', 'the Mobilerun fork at c5467e6'), ...grade('Google', 'Google’s original grader at 30583e2'),
      stat('Over budget', 'Tasks with more device actions than the default step budget.', 'tasks'),
      stat('Median time', 'Median agent session time, excluding setup, reset and grading.', 's'),
      stat('Total time', 'Total agent session time across all 116 tasks.', 's'),
      stat('Median cost', 'Median model cost per task, including helper calls.', 'USD'),
      stat('Total cost', 'Model cost for all 116 tasks, excluding server and emulator time.', 'USD'),
      stat('Action model', 'Model cost for choosing actions across all tasks.', 'USD'),
      stat('Check models', 'Model cost for checking lists and saved changes across all tasks.', 'USD'),
      stat('Cache reads', 'Share of input tokens read from cache.', '%'),
      stat('Mapping', 'Tasks that used the hosted screen mapping tool.', 'tasks'),
    ],
    rows: [{ ...participant, setting, values: [100, 116, 96.8, 100, 98.3, 114, 93.9, 99.5, 22, 48.2, 8617.8, 0.017, 2.95, 2.75, 0.20, 97, 37] }],
  }, {
    key: 'lusor-time-ratios', title: 'Lusor time relative to Mobilerun', source, retrieved,
    locator: citation + 'Figure 3.', condition: comparison,
    note: 'The bands follow Lusor’s labels. The published percentages use whole numbers.',
    columns: [
      ...bands.slice(1, 5).flatMap(([, band]) => [
        stat(band, 'Tasks in this time ratio band.', 'tasks'), stat(band + ' share', 'Share of tasks in this time ratio band.', '%'),
      ]),
      ...['First quartile', 'Median', 'Third quartile'].map(q => stat(q, q + ' of the task time ratios.', 'ratio')),
    ],
    rows: [{ ...participant, setting, values: [62, 53, 41, 35, 8, 7, 5, 4, 0.150, 0.193, 0.321] }],
  }, {
    key: 'lusor-app-times', title: 'Lusor session times by app', source, retrieved,
    locator: citation + 'Figure 4.', condition: comparison,
    note: 'Lusor groups tasks under 21 app labels, including the launcher. The ratio column uses individual tasks before taking the median.',
    columns: [
      stat('Tasks', 'Tasks in Lusor’s app group.', 'count'),
      stat('Lusor', 'Median duration of a Lusor session in this group.', 's'),
      stat('Mobilerun', 'Median published Mobilerun time according to Lusor.', 's'),
      stat('Median ratio', 'Median ratio of Lusor time to Mobilerun time in this group.', 'ratio'),
    ],
    rows: apps.slice(1).map(([app, n, a, b, ratio]) => ({
      ...participant, setting: setting + ' · ' + app, values: [Number(n), parseFloat(a), parseFloat(b), Number(ratio)],
    })),
  }];
}
