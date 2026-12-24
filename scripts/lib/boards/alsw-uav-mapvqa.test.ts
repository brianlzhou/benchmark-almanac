import assert from 'node:assert/strict';
import test from 'node:test';
import alsw, { alswRows } from '../../leaderboards/alsw.ts';
import uav, { uavMapRows } from '../../leaderboards/uav-mapvqa.ts';

function table(id: string, rows: string[][]) {
  return '<table id="' + id + '">' + rows.map((cells, i) =>
    '<tr id="' + id + '.' + (i + 1) + '">' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>',
  ).join('') + '</table>';
}

function figure(id: string, rows: string[][]) {
  return '<figure id="' + id + '">' + table(id + '.2', rows) + '</figure>';
}

// Preserve the paper's paired scores, with compact synthetic diagnostics and reversed appendix order.
function toolFixture() {
  const columns = ['Model', 'Mathematics', 'Logic', 'Science', 'Algorithms', 'Question answering'];
  const labels = ['DeepSeek', 'MiniMax', 'GLM', 'Muse', 'MiMo', 'Qwen', 'HY3'];
  const scores = ['84.12', '80.76', '80.49', '80.47', '80.21', '80.16', '79.75'];
  const baseline = ['87.42', '81.37', '81.69', '86.22', '79.53', '82.84', '79.93'];
  const changes = ['-3.29', '-0.61', '-1.19', '-5.75', '+0.68', '-2.68', '-0.17'];
  return figure('S5.T2', [
    ['Model', 'QScore\\times100 (95% CI)', 'Acc a', 'Acc 0', 'Tok Infl.', 'Tool Infl.', 'TOU', 'TP (rank)', 'TE (rank)'],
    ...labels.map((k, i) => [k, scores[i] + ' (78.23–86.44)', '91.25', '88.65', '1.035', '1.282', '52.85', '0.531 (6)', '0.641 (6)']),
  ]) + figure('A2.T4', [
    ['Model', 'L1', 'L2', 'L3', 'L4'],
    ...labels.map((k, i) => [k, '9' + i + '.85', '78.02', '93.23', '73.40']).reverse(),
  ]) + figure('A2.T5', [columns, ...labels.map(k => [k, '-0.25', '0.00', '2.75', '3.00', '7.50'])]) +
    figure('A2.T6', [columns, ...labels.map(k => [k, '85.29', '90.87', '79.64', '93.69', '71.13'])]) +
    figure('A2.T7', [
      ['Model', 'QScore', 'QScore 0', '\\Delta (95% CI)', '\\Delta L1', '\\Delta L2', '\\Delta L3', '\\Delta L4'],
      ...labels.map((k, i) => [k, scores[i], baseline[i], changes[i] + ' (-6.70 to +1.32)', '-5.18', '-17.81', '+3.62', '+6.20']).reverse(),
    ]);
}

test('ALSW keeps both full-test modes, the paired change as printed and distinct confidence intervals', () => {
  const rows = alswRows(toolFixture());
  assert.equal(alsw.feed, 'https://arxiv.org/html/2612.38889v1');
  assert.equal(alsw.static, 'paper');
  assert.equal(rows.length, 14);
  assert.equal(rows.filter(r => r.low !== undefined).length, 7);
  assert.equal(alsw.aliasesOnly, true);
  assert.equal(rows.filter(r => Object.hasOwn(alsw.aliases, r.model)).length, 10);
  assert.equal(alsw.aliases['MiniMax-M3'], 'minimax-m3');
  assert.deepEqual(rows.filter(r => !Object.hasOwn(alsw.aliases, r.model) && r.low !== undefined).map(r => r.model),
    ['DeepSeek-V4.1-Flash', 'Muse-Spark-1.3-Contributor']);
  const [a, b] = rows;
  assert.deepEqual([a.setting, a.score, a.low, a.high, a.metrics!.gain, a.metrics!.gainLow, a.metrics!.gainHigh],
    ['Python and web search', 84.12, 78.23, 86.44, -3.29, -6.70, 1.32]);
  assert.equal(a.metrics!.L1, 90.85);
  assert.equal(a.metrics!.mathAccuracyGain, -0.25);
  assert.equal(a.metrics!.toolInflation, 1.282);
  assert.deepEqual(b, {
    model: a.model, setting: 'Tools disabled', score: 87.42, link: alsw.feed + '#A2.T7.2.8',
    trials: 1, metrics: { accuracy: 88.65 },
  });
  assert.equal(rows.reduce((n, r) => n + Object.keys(r.metrics!).length, 0), 210);
});

test('ALSW rejects changed headers, missing models, shifted appendix rows and inconsistent paired scores', () => {
  const page = toolFixture();
  for (const changed of [
    page + page, page.replace('Acc a', 'Acc 0'), page.replace('DeepSeek', 'GLM'), page.replace('DeepSeek', 'New'),
    page.replace('A2.T7.2.4', 'A2.T7.2.5'), page.replace('84.12', '83.12'), page.replace('78.23', '90.00'),
    page.replace('87.42', '83.16'), page.replace('-3.29', '-5.12'), page.replace('1.035', '0.985'),
    page.replace('52.85', '110.81'), page.replace('90.85', '—'), page.replace('0.531 (6)', '0.531 (8)'),
    page.replace(/<tr id="A2\.T5\.2\.8">.*?<\/tr>/, ''),
  ]) assert.throws(() => alswRows(changed));
});

// Only the Overall columns and paired differences are real scores. The synthetic task values
// differ deliberately, so calculating a headline from rounded task values would fail this test.
function mapFixture() {
  const nested = ['GPT-5.5', 'GPT-5', 'Claude Opus 4.7', 'Claude Sonnet 4.6', 'GPT-4o', 'Claude Haiku 4.5', 'GPT-4o Mini'];
  const all = [
    ['Qwen VL Max', '34.2', '33.1', '-1.1'], ['Qwen VL Plus', '25.4', '24.9', '-0.5'],
    ['Minimax-01', '34.3', '35.6', '+1.3'], ['Qwen2.5-VL-32B', '23.0', '31.8', '+8.8'],
    ['Qwen2.5-VL-7B', '23.8', '24.2', '+0.4'], ['Gemma 3 27B', '26.9', '30.1', '+3.2'],
    ['Gemma 3 12B', '24.5', '25.5', '+1.0'], ['GeoChat', '20.9', '–', '–'],
    ['Qwen2.5-VL-32B FT', '57.2', '54.1', '-3.1'], ['Qwen2.5-VL-7B FT', '47.5', '45.7', '-1.8'],
    ['Gemma 3 27B FT', '50.8', '48.5', '-2.3'], ['Gemma 3 12B FT', '44.6', '42.9', '-1.7'],
  ];
  const tasks = ['36.8', '38.5', '20.3', '27.3', '30.8', '45.0', '43.5', '31.8'];
  function main(tabular: boolean) {
    const rows = [
      ['Type', 'Model', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'Overall', ...(tabular ? ['\\boldsymbol{\\Delta}'] : [])],
      ...nested.map(m => ['Proprietary', m, ...tasks, '98.9', ...(tabular ? ['+0.0'] : [])]),
    ];
    for (const [n, [model, image, data, change]] of all.entries()) {
      if (tabular && model === 'GeoChat') continue;
      const group = n < 2 ? 'Proprietary' : n < 8 ? 'Open-weight' : 'Fine-tuned';
      rows.push([group, model, ...tasks, ...(tabular ? [data, change] : [image])]);
    }
    if (!tabular) rows.push(['', 'Chance', ...tasks, '22.8'], ['Reference', 'Human', ...tasks, '94.8']);
    return table(tabular ? 'S4.T3.11' : 'S4.T3.4', rows);
  }
  return '<figure id="S4.T3">' + main(false) + main(true) + '</figure>' +
    figure('A4.T14', [
      ['', 'Visual', 'Visual', 'Tabular', 'Tabular'], ['Model', '3.2K', '0.8K', '3.2K', '0.8K'],
      ...all.filter(([m]) => !m.startsWith('Gemma')).map(([m, v, t]) => [m, v, '99.5', t, t === '–' ? '–' : '99.9']),
    ]);
}

test('UAV-MapVQA keeps only published Test-3.2K scores in both formats and separates the adapters', () => {
  assert.equal(uav.feed, 'https://arxiv.org/html/2612.38404v1');
  assert.equal(uav.static, 'paper');
  assert.equal(uav.aliasesOnly, true);
  const rows = uavMapRows(mapFixture());
  assert.equal(rows.length, 23);
  assert.equal(rows.filter(r => r.setting?.startsWith('Visual')).length, 12);
  assert.equal(rows.filter(r => r.model === 'GeoChat').length, 1);
  assert.equal(rows.filter(r => r.model.endsWith(' FT')).length, 8);
  assert.equal(rows.filter(r => Object.hasOwn(uav.aliases, r.model)).length, 8);
  assert.equal(uav.aliases['Qwen2.5-VL-32B'], 'qwen2-5-vl-32b');
  assert.ok(rows.every(r => r.score < 60 && !/GPT|Claude|Chance|Human/.test(r.model)));
  assert.ok(rows.every(r => !r.model.endsWith(' FT') || !Object.hasOwn(uav.aliases, r.model)));
  assert.equal(rows[0].link, uav.feed + '#S4.T3.4.9');
  assert.equal(rows[0].score, 34.2);
  assert.deepEqual(rows.filter(r => r.model === 'Qwen2.5-VL-32B FT').map(r => [r.score, r.metrics!.change]),
    [[57.2, undefined], [54.1, -3.1]]);
  assert.equal(rows.at(-1)?.link, uav.feed + '#S4.T3.11.19');
});

test('UAV-MapVQA rejects split swaps, duplicates, altered model groups, bad rates and mismatched pairs', () => {
  const page = mapFixture();
  for (const changed of [
    page + page, page.replace('3.2K', '0.8K'), page.replace('T1', 'T2'), page.replace('GPT-5.5', 'Qwen VL Max'),
    page.replace('GeoChat', 'Gemma 3 12B'), page.replace('Fine-tuned', 'Open-weight'), page.replace('+8.8', '+8.7'),
    page.replace('34.2', '34.1'), page.replace('S4.T3.11.3', 'S4.T3.11.4'), page.replace('20.9', '100.1'),
    page.replace(/<tr id="S4\.T3\.4\.9">.*?<\/tr>/, ''), page.replace('–', '10.0'), page.replace('42.9', '42.99'),
  ]) assert.throws(() => uavMapRows(changed));
});

test('The fixed importer rejects article drift before reading a changed score', async t => {
  const net = t.mock.method(globalThis, 'fetch', async () => new Response('<article>' + toolFixture() + '</article>'));
  await assert.rejects(alsw.fetch(), /changed arXiv article/);
  assert.equal(net.mock.callCount(), 1);
  assert.equal(net.mock.calls[0].arguments[0], alsw.feed);
});
