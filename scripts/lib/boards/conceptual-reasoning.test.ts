import test from 'node:test';
import assert from 'node:assert/strict';
import { makeResolver } from '../models.ts';
import { criSubject } from './conceptual-reasoning.ts';

const resolve = makeResolver();

test('Conceptual Reasoning matches the dated release even when a later model shares the name', () => {
  for (const [model, company, release_date, id] of [
    ['GPT-3.5 Turbo', 'OpenAI', '2023-11-06', 'gpt-3-5-turbo-nov-2023'],
    ['GPT-4', 'OpenAI', '2023-06-13', 'gpt-4-jun-2023'],
    ['GPT-4 Turbo', 'OpenAI', '2024-04-09', 'gpt-4-turbo-apr-2024'],
    ['GPT-4o', 'OpenAI', '2024-05-13', 'gpt-4o-may-2024'],
    ['GPT-4o mini', 'OpenAI', '2024-07-18', 'gpt-4o-mini'],
    ['Gemini 2.5 Pro', 'Google DeepMind', '2025-06-17', 'gemini-2-5-pro-jun-2025'],
    ['Gemini 2.5 Flash', 'Google DeepMind', '2025-06-17', 'gemini-2-5-flash-jun-2025'],
    ['DeepSeek Chat', 'DeepSeek', '2024-12-26', 'deepseek-v3'],
  ]) {
    const row = criSubject({ model, company, release_date });
    assert.equal(row.reportedRelease, release_date);
    assert.equal('date' in row, false);
    assert.equal(resolve(row.model, row.reportedRelease)?.id, id, model);
    for (const other of [{ model, company, release_date: '2026-10-01' }, { model, company: 'Other', release_date }, { model, company, release_date: '' }]) {
      const changed = criSubject(other);
      assert.equal(resolve(changed.model, changed.reportedRelease), null, model);
    }
  }
});

test('The December Ministral API is distinct from October 2024 and from either open checkpoint', () => {
  const row = criSubject({ model: 'Ministral 3B', company: 'Mistral', release_date: '2025-12-02' });
  assert.deepEqual(row, { model: 'ministral-3b-2512', reportedRelease: '2025-12-02' });
  assert.equal(resolve(row.model, row.reportedRelease), null);
});

test('Effort variants use their base name and malformed dates stop the read', () => {
  const row = { model: 'Claude Opus 5.6 (xhigh)', base_model: 'Claude Opus 5.6', effort: 'xhigh', release_date: '2026-12-21' };
  assert.equal(criSubject(row).model, row.base_model);
  assert.equal(criSubject(row, false).model, row.model);
  for (const release_date of ['Dec 2026', '2026-02-29', '2026-15-16']) {
    assert.throws(() => criSubject({ ...row, release_date }), /Invalid CRI release date/);
  }
});
