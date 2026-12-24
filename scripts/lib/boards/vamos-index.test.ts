import assert from 'node:assert/strict';
import test from 'node:test';
import { parseVamosIndex } from '../../leaderboards/vamos-index.ts';

const entries: [string, string, number, number, number, number][] = [
  ['Gemini Live Duplex 1', 'Medium (default)', 293, 197, 516, 334],
  ['GPT-Live 1.1', 'GPT-5.6 Terra, medium (default)', 204, 179, 421, 174],
  ['GPT-Live 1', 'GPT-5.6 Terra, medium (default)', 139, 90, 306, 166],
  ['Grok Voice 3.0', 'High', 137, 101, 275, 112],
  ['Gemini 3.8 Live', 'Built-in reasoning (not adjustable)', 119, 60, 300, 32],
  ['Realtime 2.1', 'Low (default)', 107, 206, 286, 34],
  ['Gemini 4 Live', 'Minimal (default)', 77, 34, 221, 15],
  ['Gemini 3.1 Live', 'Minimal (default)', 56, 32, 175, 21],
];

function row(index: number, panel: number) {
  const [name, subtitle, ...scores] = entries[index];
  const label = name + (panel ? '' : '<small class="absub">' + subtitle + '</small>');
  return '<div class="abrow" role="listitem"><span class="abname"><svg></svg><span>' + label +
    '</span></span><span class="abtrack"><i></i><span class="abval">' + scores[panel] + '</span></span></div>';
}

const page = ['The VAmoS Index, out of 1,000', 'Debt Collection', 'VAmoS Billing', 'Veris Tau-Voice Banking']
  .map((name, i) => '<h4>' + name + '</h4><div class="abars' + (i ? '' : ' withsub') + '" role="list">' +
    entries.map((_, j) => row((j + i) % entries.length, i)).join('') + '</div>').join('');

test('VAmoS joins scores by agent, retains both GPT-Live teams and uses the published index', () => {
  const rows = parseVamosIndex('<script>' + page + '</script>' + page);
  assert.equal(rows.length, 8);
  for (const [model, subtitle, score, debt, billing, banking] of entries) {
    const entry = rows.find(r => r.model === model)!;
    assert.equal(entry.score, score);
    assert.equal(entry.trials, 3);
    assert.deepEqual(entry.metrics, { debt, billing, banking });
    if (model.startsWith('GPT-Live')) {
      assert.deepEqual(entry.models, [model, 'GPT-5.6 Terra']);
      assert.equal(entry.setting, 'GPT-5.6 Terra (medium)');
    } else {
      assert.equal(entry.models, undefined);
      assert.equal(entry.setting, subtitle);
    }
  }
  assert.equal(parseVamosIndex(page.replace('>293<', '>0<'))[0].score, 0);
});

test('VAmoS stops on missing rows, duplicate agents, swapped panels or changed settings', () => {
  const changed = [
    page.replace(' withsub', ''), page.replace('Debt Collection', 'VAmoS Billing'),
    page.replace('>293<', '>1001<'), page.replace('>293<', '>99.9<'),
    page.replace('Medium (default)', 'High'), page.replace('GPT-5.6 Terra, medium (default)', 'medium (default)'),
    page.replace('GPT-5.6 Terra', 'GPT-5.7'), page.replace('Grok Voice 3.0', 'Grok Voice 4.0'),
    page.replace('<small class="absub">High</small>', ''), page + '<div class="abars" role="list">',
    page.replace(row(0, 1), row(1, 1)), page.replace(row(0, 2), row(0, 0)), page.replace(row(3, 3), '<div class="abrow"></div>'),
    page.replace(row(3, 2), row(3, 2) + '<div class="abrow"></div>'),
  ];
  for (let i = 0; i < 4; i++) changed.push(page.replace(row(1, i), ''));
  for (const altered of changed) {
    assert.notEqual(altered, page);
    assert.throws(() => parseVamosIndex(altered), /VAmoS/);
  }
});
