// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'mmlu-pro-plus',
  paper: '2409.02257',
  terms: 'Results from Table 1 of arXiv:2409.02257. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports average accuracy across 14 subjects on MMLU-Pro+. Each signed change compares accuracy with MMLU-Pro in percentage points. The o1-preview computer science change is −67.9 as printed.',
  parts: {
    biology: { name: 'Biology', unit: '%', better: 'higher' },
    business: { name: 'Business', unit: '%', better: 'higher' },
    chemistry: { name: 'Chemistry', unit: '%', better: 'higher' },
    computerScience: { name: 'Computer Science', unit: '%', better: 'higher' },
    economics: { name: 'Economics', unit: '%', better: 'higher' },
    engineering: { name: 'Engineering', unit: '%', better: 'higher' },
    health: { name: 'Health', unit: '%', better: 'higher' },
    history: { name: 'History', unit: '%', better: 'higher' },
    law: { name: 'Law', unit: '%', better: 'higher' },
    math: { name: 'Math', unit: '%', better: 'higher' },
    other: { name: 'Other', unit: '%', better: 'higher' },
    philosophy: { name: 'Philosophy', unit: '%', better: 'higher' },
    physics: { name: 'Physics', unit: '%', better: 'higher' },
    psychology: { name: 'Psychology', unit: '%', better: 'higher' },
  },
  stats: {
    biologyChange: {
      name: 'Biology change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    businessChange: {
      name: 'Business change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    chemistryChange: {
      name: 'Chemistry change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    computerScienceChange: {
      name: 'Computer Science change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    economicsChange: {
      name: 'Economics change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    engineeringChange: {
      name: 'Engineering change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    healthChange: {
      name: 'Health change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    historyChange: {
      name: 'History change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    lawChange: {
      name: 'Law change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    mathChange: {
      name: 'Math change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    otherChange: {
      name: 'Other change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    philosophyChange: {
      name: 'Philosophy change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    physicsChange: {
      name: 'Physics change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    psychologyChange: {
      name: 'Psychology change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
    averageChange: {
      name: 'Average change from MMLU-Pro',
      unit: 'score',
      better: 'higher',
      note: 'Signed change in percentage points.',
    },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: 'c351fac7b37771d68c7d',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [15, 1, 'signedScore'],
      figureDigest: '59007bb913e1cfbbb713',
      transpose: true,
      names: {
        '1': 'Qwen2-72B-Instruct',
        '4': 'Llama-3.1-405B-Instruct',
        '5': 'Claude 3.5 Sonnet (snapshot unspecified)',
        '6': 'o1-preview',
      },
      weightRows: { '1': true, '2': false, '3': false, '4': true, '5': false, '6': false },
      metrics: {
        biology: [1, 1, 'signedScore'],
        business: [2, 1, 'signedScore'],
        chemistry: [3, 1, 'signedScore'],
        computerScience: [4, 1, 'signedScore'],
        economics: [5, 1, 'signedScore'],
        engineering: [6, 1, 'signedScore'],
        health: [7, 1, 'signedScore'],
        history: [8, 1, 'signedScore'],
        law: [9, 1, 'signedScore'],
        math: [10, 1, 'signedScore'],
        other: [11, 1, 'signedScore'],
        philosophy: [12, 1, 'signedScore'],
        physics: [13, 1, 'signedScore'],
        psychology: [14, 1, 'signedScore'],
        biologyChange: [1, 1, 'delta'],
        businessChange: [2, 1, 'delta'],
        chemistryChange: [3, 1, 'delta'],
        computerScienceChange: [4, 1, 'delta'],
        economicsChange: [5, 1, 'delta'],
        engineeringChange: [6, 1, 'delta'],
        healthChange: [7, 1, 'delta'],
        historyChange: [8, 1, 'delta'],
        lawChange: [9, 1, 'delta'],
        mathChange: [10, 1, 'delta'],
        otherChange: [11, 1, 'delta'],
        philosophyChange: [12, 1, 'delta'],
        physicsChange: [13, 1, 'delta'],
        psychologyChange: [14, 1, 'delta'],
        averageChange: [15, 1, 'delta'],
      },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'S3.p1.1': '6d2a172ea6f34868fd62' };
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
