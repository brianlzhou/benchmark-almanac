import test from 'node:test';
import assert from 'node:assert/strict';
import { wedexRows } from '../../leaderboards/wedex.ts';

// Synthetic scores in the seven reviewed configurations. Other sections repeat the same attributes.
const labels = ['Astra 6.3', 'Astra 6.2', 'Sol 6.2', 'Fable 5.2', 'Gemini 4 Neon', 'Opus 5.5', 'Gemini 4 Carbon'];
const headings = ['Model','Success rate','Steps completed','Cost per run','Cost per success','Time per run'];
const html = [
  '<p class="lb-tldr">Astra 6.3 performs best, but succeeds in only 80% of its runs.</p>',
  '<section id="overall">Rankings are based on 2,310 runs across all 33 tasks with the full harness.',
  headings.map(h => '<span role="columnheader">' + h + '</span>').join(''),
  ...labels.map((name, i) => {
    const n = 80 - i * 10;
    return '<div role="row" data-model="' + name + '" data-rate="' + n + '%" data-count="' + (264 - i * 33) +
      '/330" data-ci="10% – 90%" data-progress="92%" data-cost="$2.00" data-win="$3.00" data-time="5 min">' +
      '<b>' + name + '</b><b>' + n + '%</b> 92% $2.00 $3.00 5 min</div>';
  }),
  'Lines show 95% confidence intervals for the success rate.</section>',
  '<section id="method">All 7 models attempt all 33 tasks with the full harness, 10 runs each.',
  'All models use high reasoning effort. Each run has a 40-minute budget.</section>',
  '<section id="efficiency">330 full-harness runs per model. Decisions, calls, moves and token counts are averages per run.',
  '<table><tr>' + ['Model','Per run','Per success','Decisions','LLM calls','Reply time per call median · 90th pct.',
    'Tool calls','Moves','Tokens in','Tokens out'].map(x => '<th>' + x + '</th>').join('') + '</tr>',
  ...[...labels].reverse().map((label, i) => '<tr><td><span class="eff-full">' + label + '</span></td>' +
    ['$2.00','$3.00',4,5,'8 s · 19 s',7,2,'3.09M',(i + 1) + 'k'].map(x => '<td>' + x + '</td>').join('') + '</tr>'),
  '</table></section>',
  '<section id="ablations"><div role="row" data-model="Astra 6.3" data-rate="99%"></div></section>',
].join(' ');

test('WEDex keeps the full-harness success rate and the direct run fields', () => {
  const rows = wedexRows(html);
  assert.deepEqual(rows.map(r => r.score), [80,70,60,50,40,30,20]);
  assert.deepEqual(rows[0], { model:'Astra 6.3', score:80, setting:'Full harness · high', harness:'WEDex Harness',
    trials:330, low:10, high:90, cost:2, tokens:7000,
    metrics:{ successes:264, steps:92, costPerSuccess:3, minutes:5, inputTokens:3090000, decisions:4,
      modelCalls:5, medianSeconds:8, p90Seconds:19, toolCalls:7, moves:2 } });
});
for (const [field, before, after] of [
  ['wrong task set', 'all 33 tasks', '19 core tasks'], ['effort', 'high reasoning', 'low reasoning'],
  ['unit', 'Success rate', 'Reward'], ['missing row', 'role="row"', 'role="cell"'],
  ['duplicate entry', 'data-model="Sol 6.2"', 'data-model="Astra 6.3"'],
  ['status count', '264/330', '264/190'], ['inconsistent numerator', '264/330', '10/330'],
  ['display', '<b>80%</b>', '<b>81%</b>'], ['invalid interval', '10% – 90%', '10% – 50%'],
  ['headline', 'only 80%', 'only 79%'], ['malformed money', 'data-cost="$2.00"', 'data-cost="2.00"'],
  ['token unit', '3.09M', '3.09k'], ['latency', '8 s · 19 s', '20 s · 19 s'],
  ['efficiency price', '<td>$2.00</td>', '<td>$2.50</td>'],
  ['efficiency subset', '330 full-harness runs', '320 full-harness runs'],
  ['repeated attribute', 'data-rate="80%"', 'data-rate="4%" data-rate="80%"'],
]) test('WEDex rejects ' + field, () => assert.throws(() => wedexRows(html.replace(before, after)), /WEDex/));
test('WEDex rejects duplicate overall sections', () => assert.throws(() => wedexRows(html + html), /WEDex/));
