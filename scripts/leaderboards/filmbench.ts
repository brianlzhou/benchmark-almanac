// The publisher ranks all submissions on one page. Retain only runs covering both tasks.
// Wang et al., arXiv:2607.24241v2, Tables 7–9, supply the component scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedArticleRows } from '../lib/boards/checked-arxiv-article.ts';

const details: LeaderboardRow[] = [
  {
    model: 'Seedance 2.0',
    score: 87.66,
    metrics: {
      t2v: 88.9,
      t2vInstruction: 91.7,
      t2vTemporal: 96.1,
      t2vAesthetic: 79.0,
      r2v: 86.7,
      r2vInstruction: 87.5,
      r2vTemporal: 94.1,
      r2vAesthetic: 78.4,
      scene: 88.2,
      character: 90.5,
      prop: 53.8,
    },
  },
  {
    model: 'HappyHorse 1.1',
    score: 86.35,
    metrics: {
      t2v: 87.4,
      t2vInstruction: 90.7,
      t2vTemporal: 94.8,
      t2vAesthetic: 76.8,
      r2v: 85.5,
      r2vInstruction: 86.7,
      r2vTemporal: 93.3,
      r2vAesthetic: 76.5,
      scene: 84.0,
      character: 93.1,
      prop: 54.5,
    },
  },
  {
    model: 'HappyHorse 1.0',
    score: 85.82,
    metrics: {
      t2v: 87.0,
      t2vInstruction: 89.5,
      t2vTemporal: 94.5,
      t2vAesthetic: 76.9,
      r2v: 84.9,
      r2vInstruction: 85.0,
      r2vTemporal: 93.4,
      r2vAesthetic: 76.2,
      scene: 90.5,
      character: 93.3,
      prop: 53.7,
    },
  },
  {
    model: 'Kling 3.0 Omni',
    score: 82.9,
    metrics: {
      t2v: 86.1,
      t2vInstruction: 88.3,
      t2vTemporal: 94.7,
      t2vAesthetic: 75.1,
      r2v: 80.4,
      r2vInstruction: 78.8,
      r2vTemporal: 90.5,
      r2vAesthetic: 71.9,
      scene: 86.9,
      character: 85.8,
      prop: 47.9,
    },
  },
  {
    model: 'Veo 3.1',
    score: 79.38,
    metrics: {
      t2v: 80.8,
      t2vInstruction: 78.5,
      t2vTemporal: 90.4,
      t2vAesthetic: 73.6,
      r2v: 78.2,
      r2vInstruction: 74.7,
      r2vTemporal: 89.2,
      r2vAesthetic: 70.8,
      scene: 74.3,
      character: 73.3,
      prop: 44.3,
    },
  },
  {
    model: 'Grok Imagine Video',
    score: 78.67,
    metrics: {
      t2v: 80.9,
      t2vInstruction: 82.0,
      t2vTemporal: 89.0,
      t2vAesthetic: 71.6,
      r2v: 76.9,
      r2vInstruction: 71.2,
      r2vTemporal: 90.3,
      r2vAesthetic: 69.3,
      scene: 85.2,
      character: 86.0,
      prop: 48.6,
    },
  },
];
const reviewed: Record<string, [string, number]> = {
  'Seedance 2.0': ['T2V, R2V', 87.6692044],
  'HappyHorse 1.1': ['T2V, R2V', 86.3370402],
  'HappyHorse 1.0': ['T2V, R2V', 85.8251497],
  'Kling 3.0': ['T2V', 85.8],
  'Kling 3.0 Omni': ['T2V, R2V', 82.9111206],
  'Vidu Q3 Pro': ['T2V', 80.9],
  'Veo 3.1': ['T2V, R2V', 79.3454234],
  'Grok Imagine Video': ['T2V, R2V', 78.6621899],
  'Vidu Q2 Pro': ['R2V', 71.4],
  'Hailuo 2.3': ['T2V', 68.9],
};
const board: Leaderboard = {
  ...{
    benchmark: 'filmbench',
    url: 'https://huggingface.co/datasets/skylenage/FilmBench',
    feed: 'https://huggingface.co/datasets/skylenage/FilmBench/raw/main/README.md',
    terms:
      'Wang et al. publish aggregate rankings on the FilmBench dataset card under Apache-2.0. Their paper supplies task scores. This reader uses only aggregate results.',
    headline:
      'The headline is the published average across all 1,169 prompts on a 0–100 scale. Four single-task runs stay out. Task scores come from Tables 7–9 of the paper.',
    parts: {
      t2v: { name: 'Text to video · Overall', unit: 'score', better: 'higher', group: 'Text to video' },
      t2vInstruction: {
        name: 'Text to video · Instruction following',
        unit: 'score',
        better: 'higher',
        group: 'Text to video',
      },
      t2vTemporal: {
        name: 'Text to video · Temporal continuity',
        unit: 'score',
        better: 'higher',
        group: 'Text to video',
      },
      t2vAesthetic: {
        name: 'Text to video · Aesthetic quality',
        unit: 'score',
        better: 'higher',
        group: 'Text to video',
      },
      r2v: { name: 'Reference to video · Overall', unit: 'score', better: 'higher', group: 'Reference to video' },
      r2vInstruction: {
        name: 'Reference to video · Instruction following',
        unit: 'score',
        better: 'higher',
        group: 'Reference to video',
      },
      r2vTemporal: {
        name: 'Reference to video · Temporal continuity',
        unit: 'score',
        better: 'higher',
        group: 'Reference to video',
      },
      r2vAesthetic: {
        name: 'Reference to video · Aesthetic quality',
        unit: 'score',
        better: 'higher',
        group: 'Reference to video',
      },
      scene: { name: 'Scene space', group: 'Reference fidelity', unit: 'score', better: 'higher' },
      character: { name: 'Character appearance', group: 'Reference fidelity', unit: 'score', better: 'higher' },
      prop: { name: 'Prop reference', group: 'Reference fidelity', unit: 'score', better: 'higher' },
    },
    stats: {
      publishedRank: {
        name: 'Publisher rank across all submissions',
        unit: 'count',
        better: 'lower',
        note: 'The published order includes four systems tested on one task only.',
      },
      videoCount: { name: 'Generated videos', unit: 'count' },
    },
  },
  async fetch() {
    const card = (await fetchText(board.feed)).replace(/\r\n/g, '\n');
    for (const marker of [
      'license: apache-2.0',
      '## 3. Overall Rankings',
      '### Overall (All Models)',
      '## 4. Directory Structure',
      '| Total prompts | **1,169** (T2V: 515, R2V: 654) |',
      '| T2V videos | 515 prompts × 9 models = 4,635 |',
      '| R2V videos | 654 prompts × 7 models = 4,578 |',
      'Rankings are computed as the average `machine_overall` score across all prompts for each model.',
      'Scores are aggregated bottom-up: **L3 → L2 → L1 → Overall** (arithmetic mean at each level). All scores are on a 0–100 scale.',
      'https://arxiv.org/abs/2607.24241v1',
    ]) {
      if (card.split(marker).length !== 2) throw new Error('Review FilmBench scope, edition, or scoring method');
    }
    const begin = card.indexOf('### Overall (All Models)\n');
    const end = card.indexOf('## 4. Directory Structure\n');
    if (begin < 0 || end <= begin) throw new Error('Missing FilmBench overall ranking');
    const rows = card
      .slice(begin, end)
      .trim()
      .split('\n')
      .slice(1)
      .filter((line) => line.trim());
    if (
      rows.shift() !== '| Rank | Model | Avg Score | Tasks | Videos |' ||
      !/^\|(?:-+\|){5}$/.test(rows.shift() ?? '') ||
      rows.length !== Object.keys(reviewed).length
    ) {
      throw new Error('Review FilmBench ranking columns or roster');
    }
    const paper = await checkedArticleRows(
      'https://arxiv.org/html/2607.24241v2',
      'f89f0712871159553127fcd84ca090e8e5813aec521b9f9ce168e9824f3a102a',
      details,
    );
    const full = new Map(paper.map((r) => [r.model, r]));
    const seen = new Set<string>(),
      output: LeaderboardRow[] = [];
    let previous = Infinity;
    for (const [index, line] of rows.entries()) {
      const match = line.match(
        /^\| (\d+) \| ([^|]+) \| ((?:0|[1-9]\d?|100)\.\d{2}) \| (T2V, R2V|T2V|R2V) \| (1,169|515|654) \|$/,
      );
      if (!match) throw new Error('Unexpected FilmBench row');
      const [, rank, model, raw, tasks, videos] = match;
      const score = Number(raw);
      if (
        !Object.hasOwn(reviewed, model) ||
        seen.has(model) ||
        index + 1 !== Number(rank) ||
        score > 100 ||
        score > previous ||
        reviewed[model][0] !== tasks ||
        Math.abs(score - reviewed[model][1]) > 0.055001
      ) {
        throw new Error('Review FilmBench identity, rank, or agreement with the paper');
      }
      previous = score;
      seen.add(model);
      const required = tasks === 'T2V, R2V' ? '1,169' : tasks === 'T2V' ? '515' : '654';
      if (required !== videos) throw new Error('FilmBench task and prompt counts disagree');
      if (videos !== '1,169') continue;
      const entry = full.get(model);
      if (!entry?.metrics) throw new Error('Missing FilmBench task results');
      output.push({
        model: model === 'Veo 3.1' ? 'Veo 3.1 (audio setting unspecified)' : model,
        score,
        metrics: { ...entry.metrics, publishedRank: Number(rank), videoCount: 1169 },
      });
    }
    if (output.length !== 6) throw new Error('Unexpected number of complete FilmBench runs');
    return output;
  },
};

export default board;
