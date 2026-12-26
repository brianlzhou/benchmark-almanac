// Tests for the model-name matcher: run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeResolver } from './models.ts';

const resolve = makeResolver();

test('a date stamp picks that snapshot, not the newest', () => {
  assert.equal(resolve('gpt-4o-2024-05-13')?.id, 'gpt-4o-may-2024');
  assert.equal(resolve('gpt-4o-2024-08-06')?.id, 'gpt-4o-aug-2024');
  assert.equal(resolve('gpt-4o-2024-11-20')?.id, 'gpt-4o-nov-2024');
});

test('a vendor prefix and a trailing date are dropped', () => {
  assert.equal(resolve('anthropic/claude-opus-4-20250514')?.id, 'claude-opus-4');
});

test('an effort in parentheses becomes the setting', () => {
  assert.deepEqual(resolve('Claude Opus 5.5 (max)'), { id: 'claude-opus-5-5', setting: 'max' });
  assert.equal(resolve('Grok 4 Fast (High reasoning)')?.setting, 'high');
  assert.deepEqual(resolve('GPT-5 mini (Default)'), { id: 'gpt-5-mini', setting: 'default' });
});

test('"non-reasoning" and "no reasoning" keep the whole label', () => {
  assert.equal(resolve('Grok 4 Fast (Non-Reasoning)')?.setting, 'non-reasoning');
  assert.equal(resolve('Grok 4 Fast (No reasoning)')?.setting, 'no reasoning');
  assert.deepEqual(resolve('grok-4-fast-non-reasoning'), { id: 'grok-4-fast', setting: 'non-reasoning' });
});

test('empty keys never match', () => {
  assert.equal(resolve('★★★'), null);
  assert.equal(resolve('—'), null);
});

test('dropping a brand cannot turn a version into a model name', () => {
  for (const name of ['医大模型2.0', '2', '2.0', '13', '2.1', 'vendor/2.0 (high)', 'OpenAI 2.0', '2-preview']) {
    assert.equal(resolve(name), null, name);
  }
  assert.equal(resolve('Claude 2.0')?.id, 'claude-2');
  assert.equal(resolve('Claude 1.3')?.id, 'claude-1-3');
  assert.equal(resolve('Claude 2.1')?.id, 'claude-2-1');
});

test('explicit numeric aliases keep decimals and symbols alone cannot match', () => {
  const local = makeResolver({ '2.1': 'claude-2-1', '⭐️': 'claude-2' });
  assert.equal(local('２.１')?.id, 'claude-2-1');
  for (const name of ['21', '2-1', '⭐️', '✈️']) assert.equal(local(name), null, name);
});

test('model keys keep letters in every script, including board aliases', () => {
  const local = makeResolver({ '甲模型2.0': 'claude-2', '乙模型2.0': 'claude-2-1', '甲模型': 'claude-1-3' });
  assert.equal(local('甲模型２.０')?.id, 'claude-2');
  assert.equal(local('乙模型2.0')?.id, 'claude-2-1');
  assert.equal(local('甲模型')?.id, 'claude-1-3');
  for (const name of ['丙模型2.0', '2', '別名GPT-4o', 'מערכת o3', 'Тест GLM-5.3 Prime', 'Tlu 3 405B']) {
    assert.equal(local(name), null, name);
  }
  assert.equal(local('Tu\u0308lu 3 405B')?.id, 'tulu-3-405b');
  assert.equal(local('Ｏｐｕｓ ５.５')?.id, 'claude-opus-5-5');
});

test('subscript digits and π read as plain ones', () => {
  assert.equal(resolve('π₀')?.id, 'pi0');
  assert.equal(resolve('π₀.₅')?.id, 'pi0-5');
  assert.equal(resolve('π0.5')?.id, 'pi0-5');
});

test('model punctuation keeps distinct catalog names apart', () => {
  for (const name of ['pi*0.6', 'π*₀.₆', 'π∗0.6', 'pi-star-0.6', 'π*0.6']) {
    assert.equal(resolve(name)?.id, 'pi-star-0-6', name);
  }
  for (const name of ['π0.6', 'π₀.₆', 'pi06', 'pi0-6']) assert.equal(resolve(name)?.id, 'pi0-6', name);
  for (const name of ['Claude 13', 'claude-21', 'Anthropic Claude 21 (high)']) assert.equal(resolve(name), null, name);
  assert.equal(resolve('anthropic/claude-2-1')?.id, 'claude-2-1');
  assert.equal(resolve('Claude 1.3')?.id, 'claude-1-3');
});

test('an alias to a model that does not exist is skipped', () => {
  const r = makeResolver({ 'Some Board Name': 'no-such-model' });
  assert.equal(r('Some Board Name'), null);
});

test("Claude's tier and version match in either order", () => {
  assert.equal(resolve('Claude Sonnet 3.7')?.id, 'claude-3-7-sonnet');
  assert.equal(resolve('Claude-4.5-Sonnet')?.id, 'claude-sonnet-4-5');
  assert.equal(resolve('Claude-4-Sonnet-20250514')?.id, 'claude-sonnet-4');
  assert.equal(resolve('Claude Haiku 3.5')?.id, 'claude-3-5-haiku');
});

test("a release tag in parentheses is dropped, and its month picks the snapshot", () => {
  assert.equal(resolve('Gemini 2.5 Flash (Apr \'25 Preview)')?.id, 'gemini-2-5-flash-apr-2025');
  assert.equal(resolve('Gemini 2.5 Pro (May \'25 Preview)')?.id, 'gemini-2-5-pro-may-2025');
  assert.equal(resolve("Gemini 3.1 Pro (Feb 26' Preview)")?.id, 'gemini-3-1-pro');
  assert.equal(resolve('DeepSeek V4 Flash (preview)')?.id, 'deepseek-v4-flash');
  // a parenthesis that is neither a tag nor an effort still blocks the match
  assert.equal(resolve('Gemini 3 Pro (some agent)'), null);
});

test("a maker's name before the model's own is dropped, but not a brand that is part of the name", () => {
  assert.equal(resolve('OpenAI o3')?.id, 'o3');
  assert.equal(resolve('OpenAI-o1-mini')?.id, 'o1-mini');
  assert.equal(resolve('Moonshot AI Kimi K2.7 Code')?.id, 'kimi-k2-7-code');
  assert.equal(resolve('Google Gemini 3.8 Flash TTS')?.id, 'gemini-3-8-flash-tts');
  // Qwen's word drops only when it comes twice, so "Qwen 3" never becomes "3"
  assert.equal(resolve('Qwen Qwen3.7-Plus')?.id, 'qwen3-7-plus');
  assert.equal(resolve('Qwen 3'), null);
});

test('a name that carries a setting resolves to the model at that setting', () => {
  assert.deepEqual(resolve('GLM-5.3 Prime'), { id: 'glm-5-3', setting: 'prime', variant: true });
  assert.deepEqual(resolve('z-ai/GLM-5.3 Prime'), { id: 'glm-5-3', setting: 'prime', variant: true });
  // the plain name still means the model with no setting
  assert.equal(resolve('GLM-5.3')?.setting, undefined);
});

test('English Whisper keeps its owner and its checkpoint separate', () => {
  for (const size of ['tiny', 'base', 'small', 'medium']) {
    const name = 'whisper-' + size;
    assert.equal(resolve(name + '.en')?.id, name + '-en');
    assert.equal(resolve('openai/' + name + '.en')?.id, name + '-en');
    assert.equal(resolve('openai/' + name)?.id, name);
    assert.equal(resolve('another-owner/' + name + '.en'), null);
    assert.equal(resolve('another-owner/' + name + '.en (high)'), null);
  }
  assert.equal(resolve('Deepgram Nova-2')?.id, 'deepgram-nova-2');
  assert.notEqual(resolve('nova-2')?.id, 'deepgram-nova-2');
  assert.notEqual(resolve('amazon/nova-2')?.id, 'deepgram-nova-2');
});

test('Deep Research retains its publisher before model matching strips prefixes', () => {
  for (const name of [
    'Anthropic Deep Research', 'Google Deep Research', 'Google DeepMind Deep Research',
    'Meta DeepResearch', 'xAI Deep Research', 'google/deep-research', 'vendor/deep-research (high)',
    'google_deep_research_high', 'vendor/Anthropic Deep Research',
  ]) assert.equal(resolve(name), null, name);
  for (const name of ['OpenAI Deep Research', 'openai/deep-research', 'Deep Research', 'o3-deep-research']) {
    assert.equal(resolve(name)?.id, 'deep-research', name);
  }
  assert.equal(resolve('OpenAI o4-mini Deep Research')?.id, 'o4-mini-deep-research');
  assert.equal(resolve('Anthropic Claude Opus 4')?.id, 'claude-opus-4');
});

test('HELM Classic model names keep the edition and publisher', () => {
  for (const [name, owner, base, baseId] of [
    ['mpt-30b-instruct', 'mosaicml', 'MPT-30B', 'mpt-30b'],
    ['falcon-40b-instruct', 'tiiuae', 'Falcon-40B', 'falcon-40b'],
    ['code-davinci-002', 'openai', 'text-davinci-002', 'davinci-002'],
  ]) {
    assert.equal(resolve(name)?.id, name);
    assert.equal(resolve(owner + '/' + name)?.id, name);
    assert.equal(resolve('other/' + name), null);
    assert.equal(resolve(base)?.id, baseId);
  }
});

test('Mistral 7B v0.3 separates base, Instruct and third-party checkpoints', () => {
  const instruct = 'Mistral-7B-Instruct-v0.3';
  const base = 'Mistral-7B-v0.3';
  for (const prefix of ['', 'mistralai/']) {
    assert.equal(resolve(prefix + instruct)?.id, 'mistral-7b-instruct-v0-3');
    assert.equal(resolve(prefix + base)?.id, 'mistral-7b-v0-3');
  }
  assert.equal(resolve('Mistral-7B')?.id, 'mistral-7b-v0-1');
  assert.equal(resolve('Mistral-7B-Instruct')?.id, 'mistral-7b-instruct-v0-1');
  const local = makeResolver({ [instruct]: 'mistral-7b-instruct-v0-3', [base]: 'mistral-7b-v0-3' });
  for (const name of [base, instruct, 'Mistral7BInstructv0.3', 'Mistral 7B Instruct v0.3', 'mistral-7b-instruct-v0-3']) {
    assert.equal(resolve('MaziyarPanahi/' + name), null);
    assert.equal(local('other/' + name + ' (high)'), null);
  }
  const reviewed = makeResolver({ ['specific/' + instruct]: 'mistral-7b-instruct-v0-3' });
  assert.equal(reviewed('specific/' + instruct)?.id, 'mistral-7b-instruct-v0-3');
  assert.equal(reviewed('unreviewed/' + instruct), null);
});

test('H3 Max is a distinct video model even when the board includes the host', () => {
  for (const name of ['MiniMax H3 Max', 'MiniMax H3 Max (fal)', 'H3 Max', 'minimax-h3-max']) {
    const hit = resolve(name);
    assert.equal(hit?.id, 'minimax-h3-max');
    assert.equal(hit?.setting, undefined);
  }
  assert.equal(resolve('MiniMax H3')?.id, 'minimax-h3');
  assert.notEqual(resolve('MiniMax H3 Max Turbo')?.id, 'minimax-h3-max');
});
