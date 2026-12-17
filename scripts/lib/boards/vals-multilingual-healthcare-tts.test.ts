import test from 'node:test';
import assert from 'node:assert/strict';
import { healthcareTtsRows, originalVoices } from '../../leaderboards/vals-multilingual-healthcare-tts.ts';

function fixture() {
  const names = [...originalVoices, ['Another voice', 'another/voice'] as const];
  const tasks = { overall: 'Overall', de: 'German', en: 'English (US)', es: 'Spanish (Spain)',
    fr: 'French', it: 'Italian', pt: 'Portuguese (Brazil)' };
  const data = Object.fromEntries(Object.keys(tasks).map(lang => [lang, Object.fromEntries(names.map(([, key], i) =>
    [key, { accuracy: i === 0 ? 62.201 : 62.199, latency: 2, stderr: 1,
      cost_per_test: key === 'microsoft/MAI-Voice-2.1' ? null : 0.00291 }]))]));
  const row = (cells: string[]) => '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>';
  const html = '<table>' + row(['Rank', 'Model', 'Term Pass Rate (%)', 'Cost / Test', 'Generation Time']) +
    names.map(([model, key], i) => row([String(i + 1), model, '62.20',
      data.overall[key].cost_per_test === null ? '-' : '$0.0029', '2.00s'])).join('') + '</table>' +
    names.reverse().map(([name, key]) => '<div aria-label="' + name + ': 30%" data-entity-row="' + key + '"></div>').join('');
  return { html, view: { metadata: { benchmark_id: 'multilingual_healthcare_tts', version: '1', tasks }, tasks: data } };
}

test('Vals matches by voice key, preserves precision and accepts a complete new voice', () => {
  const { html, view } = fixture();
  const rows = healthcareTtsRows(html, view);
  assert.equal(rows.length, 19);
  assert.deepEqual(rows.slice(0, 2).map(r => r.score), [62.201, 62.199]);
  assert.equal(rows.at(-1)?.model, 'Another voice');
  assert.equal(rows[0].metrics?.ptCost, 0.00291);
  const free = rows.find(r => r.model === 'MAI-Voice 2.1');
  assert.ok(free);
  assert.equal(free.cost, undefined);
  assert.equal(free.metrics?.enCost, undefined);
});

test('Vals rejects a reused key, a conflicting label, a renamed original and a table disagreement', () => {
  const { html, view } = fixture();
  for (const altered of [
    html.replace('another/voice', 'google/gemini-4-live'),
    html + '<div data-entity-row="other/one" aria-label="Another voice: 25%"></div>',
    html.replaceAll('Gemini 4 Live', 'Changed voice'),
    html.replace('62.20', '62.21'),
    html.replace('$0.0029', '$0.02'),
    html.replace('Cost / Test', 'Cost / Minute'),
  ]) assert.throws(() => healthcareTtsRows(altered, view));
});

test('Vals rejects incomplete, mismatched and rescaled language data', () => {
  const { html, view } = fixture();
  const key = 'another/voice';
  const original = view.tasks.de[key];
  delete view.tasks.de[key];
  assert.throws(() => healthcareTtsRows(html, view), /task changed/);
  view.tasks.de[key] = { ...original, accuracy: 0.62199 };
  assert.throws(() => healthcareTtsRows(html, view), /breakdown/);
  view.tasks.de[key] = { ...original, stderr: -1 };
  assert.throws(() => healthcareTtsRows(html, view), /Incomplete/);
  view.tasks.de[key] = original;
  view.metadata.version = '2';
  assert.throws(() => healthcareTtsRows(html, view), /edition/);
});
