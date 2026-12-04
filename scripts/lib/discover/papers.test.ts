// Tests for paper feeds: arXiv queries, HF Daily Papers sweep boost, and NeurIPS Virtual HTML parsing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arxivQueries, hfPaperStageA, parseNeuripsVirtualHtml } from './papers.ts';

test('arxivQueries includes a tight ARXIV_CORE secondary query for hidden-title benchmarks', () => {
  const qs = arxivQueries('2026-11-30', '2026-12-03');
  assert.equal(qs.length, 2);
  assert.match(qs[0].q, /\(ti:benchmark OR abs:benchmark\)/);
  assert.match(qs[1].q, /abs:"leaderboard"/);
  assert.match(qs[1].q, /abs:"evaluation suite"/);
  assert.match(qs[1].q, /abs:"testbed"/);
  assert.match(qs[1].q, /abs:"eval suite"/);
  assert.match(qs[1].q, /cat:cs\.CL/);
  assert.doesNotMatch(qs[1].q, /cat:cs\.CV/);
});

test('hfPaperStageA promotes high-upvote sweep papers with an artifact link even without "benchmark"', () => {
  const title = 'LEAP: Evaluating Real-World Autonomous Planning';
  const abs = 'We evaluate 14 frontier models on long-horizon planning tasks. Code and data at https://github.com/org/leap.';
  // Passes with upvotes >= 15 + SWEEP + link
  assert.equal(hfPaperStageA(title, abs, 22, true), 5);
  // Stays below 5 without enough upvotes or without an artifact link
  assert.ok(hfPaperStageA(title, abs, 10, true) < 5);
  assert.ok(hfPaperStageA(title, abs, 25, false) < 5);
});

test('parseNeuripsVirtualHtml extracts titles, links, and abstracts from Oral and Spotlight cards', () => {
  const html = `
    <div class="card">
      <h3 class="event-title">
        <a href="/virtual/2026/oral/139560">mRNABench: A curated benchmark for mRNA property prediction</a>
      </h3>
      <div class="abstract-text" id="abstract-139560">
        We introduce mRNABench, a benchmark evaluating 12 models. Code: https://github.com/bio/mrnabench.
      </div>
    </div>
  `;
  const papers = parseNeuripsVirtualHtml(html, 'oral');
  assert.deepEqual(papers, [
    {
      id: '139560',
      title: 'mRNABench: A curated benchmark for mRNA property prediction',
      abstract: 'We introduce mRNABench, a benchmark evaluating 12 models. Code: https://github.com/bio/mrnabench.',
      url: 'https://neurips.cc/virtual/2026/oral/139560',
      kind: 'oral',
    },
  ]);
});
