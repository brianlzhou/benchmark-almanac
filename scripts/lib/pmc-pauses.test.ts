import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boardKindOf } from '../../src/lib/board-updates.ts';
import { pausedBoard, pausedURL } from '../../src/lib/source-pauses.ts';
import { brokenBoards } from '../../src/lib/tasks.ts';
import { makeReader } from './discover/core.ts';
import { fetchText } from './util.ts';

const readsArticles = [
  '2018-n2c2-cohort-selection-for-clinical-trials',
  'banglaser',
  'bcsc-self-assessment-program',
  'biored',
  'clef-tar-2019-task-2',
  'clinical-abbreviation-sense-inventory',
  'copious-biodiversity-ner',
  'drugprot',
  'ebm-nlpmod',
  'i2b2-2006-smoking',
  'i2b2-2009-medication',
  'i2b2-uthealth-2014-heart-disease',
  'japanese-dental-hygienist-exam-2025',
  'korean-dental-licensing-2024-2025',
  'made-1-0',
  'mimic-iv-bhc',
  'n2c2-2018-ade-medication-extraction',
  'n2c2-2022-contextualized-medication-event-extraction',
  'n2c2-2022-assessment-plan-reasoning',
  'semeval-2015-clinical-text',
  'stepup-gym-attendance-forecasts',
  'uc-merced-land-use-classification',
];
const citations = [
  'aap-periodontics-in-service-examination',
  'bc5cdr',
  'hallym-womens-health-nursing-exam',
  'medquad',
  'mtsamples-clinical-entity-recognition',
  'plaba-abstract-adaptation-2023',
  'uw-section-chunker-i2b2-discharge',
  'vaers-influenza-gbs',
  'taiwan-dental-technician-exam-2023',
];

test('article pages stay out of automated reads, including discovery', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  const discovery = makeReader('test', new AbortController().signal);
  const article = 'https://PMC.NCBI.NLM.NIH.GOV.:443/articles/PMC8822539/#fig1';
  assert.ok(pausedURL(article));
  assert.ok(pausedURL('https://pmc.ncbi.nlm.nih.gov/articles'));
  assert.ok(!pausedURL('https://pmc.ncbi.nlm.nih.gov/articles-index'));
  assert.ok(!pausedURL('https://pmc.ncbi.nlm.nih.gov.example.org/articles/'));
  assert.ok(!pausedURL('https://pmc.ncbi.nlm.nih.gov/api/oai/v1/mh/?verb=Identify'));
  assert.ok(!pausedURL('https://pmc-oa-opendata.s3.amazonaws.com/PMC11178099.319/PMC11178099.319.xml'));
  assert.ok(pausedBoard({ url: article, feed: 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC123/fullTextXML' }));
  assert.ok(pausedBoard({ url: article, feed: 'https://voicearena.com/' }));
  await assert.rejects(discovery.text(article), /paused/);
  await assert.rejects(fetchText(article), /paused/);
  assert.equal(net.mock.callCount(), 0);
});

test('primary and secondary PMC page reads stop before any network access', async (t) => {
  const net = t.mock.method(globalThis, 'fetch', () => { throw new Error('unexpected request'); });
  for (const id of readsArticles) {
    const board = (await import('../leaderboards/' + id + '.ts')).default;
    const stored = { url: board.url, feed: board.feed, retrieved: '2026-12-17', failed: { date: '2026-12-21', error: 'prior error' } };
    assert.equal(board.benchmark, id);
    assert.ok(pausedBoard(board), id);
    assert.equal(boardKindOf(stored, '2026-12-21', id), 'paused', id);
    assert.equal(brokenBoards({ [id]: stored }).size, 0, id);
    await assert.rejects(board.fetch(), /paused/, id);
  }
  assert.equal(net.mock.callCount(), 0);
});

test('approved feeds keep the human citation and sharing a report does not pause other studies', async () => {
  for (const id of citations) {
    const board = (await import('../leaderboards/' + id + '.ts')).default;
    assert.ok(pausedURL(board.url), id);
    assert.ok(!pausedURL(board.feed), id);
    assert.ok(!pausedBoard(board), id);
    assert.ok(pausedBoard({ ...board, feed: board.url }), id);
  }
  const stepup = (await import('../leaderboards/stepup-gym-attendance-forecasts.ts')).default;
  const other = (await import('../leaderboards/climate-tournament-belief-policy-forecasts.ts')).default;
  assert.equal(stepup.url, other.url);
  assert.equal(stepup.feed, other.feed);
  assert.ok(!pausedBoard(other));
  assert.equal(boardKindOf(other, undefined, other.benchmark), 'paper');
});
