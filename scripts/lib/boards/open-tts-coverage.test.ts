import assert from 'node:assert/strict';
import test from 'node:test';
import { openTtsCoverage, openTtsLanguages, openTtsSource } from '../../../src/lib/open-tts-coverage.ts';
import { openTtsMeasureRuns } from '../../../src/lib/open-tts-results.ts';
import { eligibleRuns, voidHeadline, voidStoredHeadline } from '../../../src/lib/score-eligibility.ts';
import type { Score } from '../../../src/lib/types.ts';
import { checkOpenTtsTable } from './open-tts-coverage.ts';

const prefix = 'open-tts-leaderboard-1-';
function result(id: string, tested: number): Score {
  const languages = openTtsLanguages(id)!;
  const values = Object.fromEntries(languages.slice(0, tested).map(({ key }, i) => [key, i]));
  return { benchmark: id, model: 'model', source: 'leaderboard', unit: '%', setting: 'Without voice cloning',
    date: '2026-10-01', value: 2.43, metrics: { ...values, languagesScored: tested, averageRtfx: 1.2, averageSim: 90 },
    info: { link: 'https://example.org/model', params: 0.08, license: 'apache-2.0' } };
}

test('Open TTS checks all eight exact IDs and counts only their expected finite language results', () => {
  for (const [minor, total] of [9, 9, 9, 23, 23, 23, 24, 36].entries()) {
    const id = prefix + minor;
    const languages = openTtsLanguages(id)!;
    assert.equal(languages.length, total);
    assert.equal(new URL(openTtsSource(id)!).searchParams.get('version'), minor === 7 ? '1.7.3' : '1.' + minor + '.0');
    assert.equal(languages[0].key, minor === 7 ? 'englishWer' : 'English WER');
    const full = result(id, total).metrics!;
    assert.equal(voidHeadline(id, false, full), false);
    const short = result(id, total - 1).metrics!;
    for (const m of [null, undefined, short, { ...short, languagesScored: total, otherWer: 4 },
      { ...full, [languages[0].key]: NaN }, { ...full, [languages[1].key]: Infinity },
      ...[0, -1, total + 1, total - 0.5, NaN].map(languagesScored => ({ ...full, languagesScored }))]) {
      assert.equal(voidHeadline(id, true, m), true);
      assert.equal(voidStoredHeadline([id, 'model', null, null, 0, null, null, null, m, { verified: true }]), true);
    }
    assert.equal(voidStoredHeadline([id, 'model', null, null, 0, null, null, null, full]), false);
  }
  for (const id of ['8', '9', '10', '11', '01', '7-en', '0-ru', ''].map(s => prefix + s).concat('open-tts-leaderboard')) {
    assert.equal(openTtsCoverage(id, null), undefined);
    assert.equal(voidHeadline(id, false), false);
  }
  assert.equal(voidStoredHeadline(['samepinout-v0']), true);
  assert.equal(voidStoredHeadline(['vibecodingbench']), true);
});

test('both voice settings retain their language scores, but only the best complete run contributes a headline', () => {
  const id = prefix + '7';
  const full = { ...result(id, 36), value: 5.35 };
  const other = { ...result(id, 36), setting: 'Voice cloning', value: 5.96 };
  const partial = { ...result(id, 8), setting: 'Voice cloning' };
  const unlisted = { ...result(id, 1), model: '', name: 'Unlisted', value: 0.74 };
  const input = [full, other, partial, unlisted];
  const untouched = structuredClone(input);
  const { ranked, parts } = eligibleRuns(input);
  assert.deepEqual(ranked, [full, other]);
  assert.deepEqual(parts.map(p => p.reportedMean), [2.43, 0.74]);
  assert.equal(parts[1].name, 'Unlisted');
  assert.equal(parts[0].setting, partial.setting);
  assert.equal(parts[0].date, partial.date);
  assert.deepEqual(parts[0].info, partial.info);
  assert.deepEqual(parts[0].metrics, partial.metrics);
  assert.ok(parts.every(p => !('value' in p)));
  const display = openTtsMeasureRuns(id, [...ranked, ...parts], new Set([full]));
  assert.deepEqual(display.map(r => r.value), [5.35, undefined, undefined, undefined]);
  assert.equal(display[1].metrics?.catalanWer, 35);
  assert.equal(display[2].metrics?.englishWer, 0);
  assert.deepEqual(display[3].metrics, { englishWer: 0 });
  assert.equal(display[2].metrics?.averageSim, undefined);
  assert.ok(display.every(r => !('languagesScored' in r.metrics!)));
  assert.deepEqual(input, untouched);
});

test('the release reader rejects selection, denominator and rank changes before a sync can replace either setting', () => {
  const id = prefix + '0';
  const headers = ['Rank', 'Coverage', ...openTtsLanguages(id)!.map(l => l.header)];
  const full = [1, '9/9', 0, 1, 2, 3, 4, 5, 6, 7, 8];
  const partial = [null, '2/9', 0, 1, null, null, null, null, null, null, null];
  assert.deepEqual(checkOpenTtsTable(id, { headers, data: [full, partial] }), [9, 2]);
  for (const value of ['2/8', '2/9x', '02/9', '3/9', 2, null]) {
    assert.throws(() => checkOpenTtsTable(id, { headers, data: [full, [null, value, ...partial.slice(2)]] }));
  }
  for (const data of [[], [partial], [full, full], [full, [2, ...partial.slice(1)]],
    [full, partial, [3, ...full.slice(1)]], [full, partial.slice(0, -1)], [full, [...partial.slice(0, -1), '']]]) {
    assert.throws(() => checkOpenTtsTable(id, { headers, data }));
  }
  for (const wrong of [headers.slice(1), [...headers, 'Coverage'], [...headers.slice(0, -1), headers[2]]]) {
    assert.throws(() => checkOpenTtsTable(id, { headers: wrong, data: [full] }));
  }
});
