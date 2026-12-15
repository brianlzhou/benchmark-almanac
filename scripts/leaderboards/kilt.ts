// The source reports no overall score. The headline is the plain mean of the 11 parts, computed by
// this importer. KILT (Knowledge Intensive Language Tasks) evaluates models across 11 Wikipedia-
// grounded datasets covering fact checking, entity linking, slot filling, open-domain QA, and
// dialogue, awarding KILT task credit only when the model retrieves the supporting provenance page.
// Table 5 reports test-set KILT scores across all 11 datasets. Only the two general explicit-
// retrieval models (BART + DPR and RAG) score all 11 tasks, so this importer computes their plain
// mean across all 11 KILT scores and leaves out the 4 task-specific baselines that cover only 1 to
// 4 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.naacl-main.200.pdf';

const tasks = [
  ['fever', 'FEVER (KILT-AC)', 'Fact checking'],
  ['aida', 'AIDA CoNLL-YAGO (KILT-AC)', 'Entity linking'],
  ['wnedWiki', 'WNED-WIKI (KILT-AC)', 'Entity linking'],
  ['wnedCweb', 'WNED-CWEB (KILT-AC)', 'Entity linking'],
  ['trex', 'T-REx (KILT-AC)', 'Slot filling'],
  ['zsre', 'Zero-Shot RE (KILT-AC)', 'Slot filling'],
  ['nq', 'Natural Questions (KILT-EM)', 'Open-domain QA'],
  ['hotpotqa', 'HotpotQA (KILT-EM)', 'Open-domain QA'],
  ['triviaqa', 'TriviaQA (KILT-EM)', 'Open-domain QA'],
  ['eli5', 'ELI5 (KILT-RL)', 'Open-domain QA'],
  ['wow', 'Wizard of Wikipedia (KILT-F1)', 'Dialogue'],
] as const;

const board: Leaderboard = {
  benchmark: 'kilt',
  static: 'paper',
  url: 'https://aclanthology.org/2021.naacl-main.200/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2021.naacl-main.200/.',
  headline: 'The paper reports no overall score, so this is the plain mean of its 11 test-set KILT task scores from Table 5.',
  parts: Object.fromEntries(tasks.map(([k, name, group]) => [k, { name, group, unit: 'score' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 5: KILT scores on the test data.')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('BART + DPR') || !block.includes('RAG')) {
      throw new Error('KILT Table 5 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.match(/(BART \+ DPR|RAG)\s+((?:\d+(?:\.\d+)?\s+){10}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      const vals = m[2].trim().split(/\s+/).map(Number);
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      const metrics: Record<string, number> = {};
      tasks.forEach(([k], i) => { metrics[k] = vals[i]; });
      rows.push({ model, score, metrics });
    }
    return checked(rows, 2);
  },
};

export default board;
