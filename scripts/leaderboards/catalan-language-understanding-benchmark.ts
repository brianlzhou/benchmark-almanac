// The source reports no overall score. The headline is the plain mean of the 7 parts, computed by
// this importer. The Catalan Language Understanding Benchmark (CLUB) evaluates Catalan language
// models on seven downstream tasks: NER, POS tagging, semantic textual similarity, text
// classification, ViquiQuAD, XQuAD-ca, and TECA entailment. This importer reads the official
// Results table from the projecte-aina/club repository README, averaging the seven primary task
// scores (using F1 for both QA tasks) and keeping all task scores and QA exact match in parts.
// Models missing any of the seven tasks are left out.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/projecte-aina/club/main/README.md';

const board: Leaderboard = {
  benchmark: 'catalan-language-understanding-benchmark',
  url: 'https://github.com/projecte-aina/club#results',
  feed,
  terms: 'The projecte-aina/club repository is published under the MIT License at https://github.com/projecte-aina/club/blob/main/LICENSE.',
  headline: 'The source reports no overall score, so this is the plain mean of its seven primary task scores (NER F1, POS F1, STS Pearson, TC accuracy, ViquiQuAD F1, XQuAD F1, and TECA accuracy).',
  parts: {
    ner: { name: 'NER (F1)', unit: 'score' },
    pos: { name: 'POS (F1)', unit: 'score' },
    sts: { name: 'STS-ca (Pearson)', unit: 'score' },
    tc: { name: 'TeCla (accuracy)', unit: '%' },
    viquiquadF1: { name: 'ViquiQuAD (F1)', unit: 'score' },
    viquiquadEm: { name: 'ViquiQuAD (EM)', unit: '%' },
    xquadF1: { name: 'XQuAD-ca (F1)', unit: 'score' },
    xquadEm: { name: 'XQuAD-ca (EM)', unit: '%' },
    teca: { name: 'TECA (accuracy)', unit: '%' },
  },
  async fetch() {
    const text = await fetchText(feed);
    const table = markdownTables(text).find((t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => c.includes('TECA')));
    if (!table) throw new Error('CLUB results table missing');
    const rows: LeaderboardRow[] = [];
    const num = (s: string | undefined) => (s && /^\d+(?:\.\d+)?$/.test(s.trim()) ? Number(s.trim()) : undefined);
    for (const cells of table.slice(1)) {
      const model = cells[0]?.trim();
      if (!model) continue;
      const ner = num(cells[1]);
      const pos = num(cells[2]);
      const sts = num(cells[3]);
      const tc = num(cells[4]);
      const [vqF1, vqEm] = (cells[5] ?? '').split('/').map(num);
      const [xqF1, xqEm] = (cells[6] ?? '').split('/').map(num);
      const teca = num(cells[7]);
      const primary = [ner, pos, sts, tc, vqF1, xqF1, teca];
      if (primary.some((v) => v === undefined) || vqEm === undefined || xqEm === undefined) continue;
      const score = Number(((primary as number[]).reduce((a, b) => a + b, 0) / primary.length).toFixed(2));
      rows.push({
        model,
        setting: 'Fine-tuned (10 epochs)',
        score,
        metrics: {
          ner: ner!,
          pos: pos!,
          sts: sts!,
          tc: tc!,
          viquiquadF1: vqF1!,
          viquiquadEm: vqEm,
          xquadF1: xqF1!,
          xquadEm: xqEm,
          teca: teca!,
        },
      });
    }
    return checked(rows, 3);
  },
};

export default board;
