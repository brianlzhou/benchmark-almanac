import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readCiiBench } from '../../leaderboards/cii-bench.ts';

// Deliberately use a different palette and order from the website.
const groups = [
  ['Text-Only', ['Llama-3-8B-Instruct', 'DeepSeek-67B-Chat', 'Qwen2-7B-Instruct']],
  ['Human', ['Human_best', 'Human_avg']],
  ['Closed-Source', ['GPT-4o', 'Claude-3.5-Sonnet', 'GLM-4V', 'Gemini-1.5 Pro', 'Qwen-VL-MAX']],
  ['Open-Source', [
    'Qwen-VL-Chat', 'idefics2-8b', 'MiniCPM-Llama3-2.5', 'CogVLM2-Llama3-Chinese-Chat', 'MiniCPM-v2.6',
    'LLaVA-1.6-34B', 'LLaVA-1.6-72B', 'Qwen2-VL-7B', 'GLM-4V-9b', 'InternVL2-Llama3-76B',
    'InternVL2-8B', 'InternVL2-40B', 'Qwen2-VL-72B',
  ]],
] as const;
const style = (i: number) => 'style="background-color: #abcde' + i + ';"';
const legend = groups.map(([group], i) => '<span class="leaderboard-label" ' + style(i) + '>' + group + '</span>').join('');
const columns = ['Model', 'Overall', 'Life', 'Art', 'Society', 'Politics', 'Environment', 'Chinese Traditional Culture', 'Positive', 'Negative', 'Neutral'];
const table = (rows: string) => legend + '<table id="table1"><tr>' + columns.map(k => '<td>' + k + '</td>').join('') + '</tr>' + rows + '</table>';
const row = (name: string, i: number) => '<tr ' + style(i) + '><td>' + name + '</td><td><b>63.8</b></td>' +
  '<td>45</td><td>32</td><td>71</td><td>55</td><!-- <td>55</td> --><td>74</td><td>46</td><td>68</td><td>64</td><td>72</td></tr>';
const body = groups.map(([, names], i) => names.map(name => row(name, i)).join('')).join('');
const parse = (html: string) => readCiiBench(html, '2026-12-18');

test('CII-Bench reads the printed overall, follows the legend and keeps humans separate', () => {
  const { rows, tables } = parse(table(body + row('Another model', 3)));
  assert.equal(rows.length, 22);
  assert.equal(rows.filter(r => r.setting === 'Text only').length, 3);
  const glm = rows.find(r => r.model === 'GLM-4V')!;
  assert.equal(glm.score, 63.8);
  assert.deepEqual(glm.metrics, { life: 45, art: 32, society: 71, politics: 55, environment: 74, culture: 46, positive: 68, negative: 64, neutral: 72 });
  assert.ok(rows.some(r => r.model === 'GPT-4o (snapshot unspecified)'));
  assert.ok(!rows.some(r => r.model.startsWith('Human')));
  assert.deepEqual(tables['cii-bench'][0].rows.map(r => r.label), ['Human best', 'Human average']);
});

test('CII-Bench rejects changed scope, incomplete rows, duplicate names and invalid scores', () => {
  const html = table(body);
  for (const changed of [
    html + html, html.replace('Politics', 'Culture'), html.replace('Text-Only', 'Video'), html.replace('#abcde0', '#abcde1'),
    html.replace(row('GPT-4o', 2), row('GPT-4o', 0)), html.replace(row('Human_avg', 1), ''),
    html.replace('Human_best', 'Unlabelled'), html.replace('GLM-4V<', 'Renamed<'),
    table(body + row('GPT-4o', 2)), table(body + row('Human_avg', 1)), html.replace('<td>71</td>', ''),
    ...['', '60/100', 'NaN', '100.1', '-1'].map(value => html.replace('63.8', value)),
  ]) assert.throws(() => parse(changed), /CII-Bench/);
});
