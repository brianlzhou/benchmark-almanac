import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Keep nested labels as text in the containing cell. Check each original
// figure before flattening it. publishedRows verifies the flattened grid.
function flattenFigure(figure: string) {
  let depth = 0;
  const flat = figure.replace(/<\/?(?:table|t[hd]|thead|tbody|tfoot|tr)\b[^>]*>/gi, (tag) => {
    if (/^<table\b/i.test(tag)) depth++;
    const output = depth > 1 ? ' ' : tag;
    if (/^<\/table\b/i.test(tag)) depth--;
    return output;
  });
  if (depth !== 0) throw new Error('Paper table changed: unbalanced nested table');
  return flat;
}

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'locov1',
  paper: '2402.07440',
  terms: 'Results from Table 3, Table 13, Table 1 of arXiv:2402.07440. The paper lists CC BY 4.0.',
  headline:
    'Tables 3 and 13 report LoCoV1 average nDCG@10 in points across 12 tasks. Table 1 adds the 2,048-token Ada run. Table 8 confirms the 32k OPL result in Table 3. The appendix reports a different 32k average.',
  parts: {
    summScreenFD: { name: 'SummScreenFD', unit: 'score', better: 'higher', group: 'nDCG@10' },
    governmentReport: { name: 'Government Report', unit: 'score', better: 'higher', group: 'nDCG@10' },
    qMSum: { name: 'QMSum', unit: 'score', better: 'higher', group: 'nDCG@10' },
    qASPERTitle: { name: 'QASPER title', unit: 'score', better: 'higher', group: 'nDCG@10' },
    qASPERAbstract: { name: 'QASPER abstract', unit: 'score', better: 'higher', group: 'nDCG@10' },
    multiFieldQA: { name: 'MultiFieldQA', unit: 'score', better: 'higher', group: 'nDCG@10' },
    '2WikiMQA': { name: '2WikiMQA', unit: 'score', better: 'higher', group: 'nDCG@10' },
    passageRetrieval: { name: 'Passage retrieval', unit: 'score', better: 'higher', group: 'nDCG@10' },
    courtListenerHTML: { name: 'CourtListener HTML', unit: 'score', better: 'higher', group: 'nDCG@10' },
    courtListenerText: { name: 'CourtListener text', unit: 'score', better: 'higher', group: 'nDCG@10' },
    legalCaseReports: { name: 'Legal case reports', unit: 'score', better: 'higher', group: 'nDCG@10' },
    stackOverflow: { name: 'Stack Overflow', unit: 'score', better: 'higher', group: 'nDCG@10' },
  },
  stats: { contextLength: { name: 'Maximum sequence length in tokens', unit: 'count' } },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'bc2ddce3d83d0c9028c1',
      rows: [1, 2, 3, 5, 6, 7, 9, 10],
      model: 0,
      score: 3,
      figureDigest: 'e73ca444bc92b76a3a89',
      names: {
        '1': 'BGE-Large-en-v1.5',
        '2': 'BGE-Large-en-v1.5',
        '3': 'E5-Mistral-7B-Instruct',
        '5': 'jina-embeddings-v2-base-en',
        '6': 'text-embedding-ada-002',
      },
      settings: {
        '1': 'Zero-shot, truncation',
        '2': 'Fine-tuned, truncation',
        '3': 'truncation',
        '5': 'truncation',
        '6': 'truncation',
        '7': 'truncation',
        '9': 'M2-BERT, 2048 tokens',
        '10': 'M2-BERT, 8192 tokens',
      },
      parameterCounts: { '1': 0.335, '2': 0.335, '3': 7.11, '5': 0.137, '7': 0.11, '9': 0.08, '10': 0.08 },
      metrics: { contextLength: 2 },
      supplements: [
        {
          anchor: 'A1.T13',
          digest: '3bd7e875da51d9b9deb4',
          rows: [2, 3, 5, 7, 9, 11, 15, 16],
          model: 0,
          metrics: {
            summScreenFD: 3,
            governmentReport: 4,
            qMSum: 5,
            qASPERTitle: 6,
            qASPERAbstract: 7,
            multiFieldQA: 8,
            '2WikiMQA': 9,
            passageRetrieval: 10,
            courtListenerHTML: 11,
            courtListenerText: 12,
            legalCaseReports: 13,
            stackOverflow: 14,
          },
          labels: {
            'BGE-Large Zeroshot': 'BGE-Large Zero-Shot',
            'BGE-Large Finetuned': 'BGE-Large Fine-tuned',
            'E5-Mistral': 'E5-Mistral',
            'Jina Embeds.': 'Jina Embeds.',
            'OpenAI Ada': 'OpenAI Ada',
            ColBERTv2: 'ColBERTv2',
            'M2-BERT-2k': 'M2-BERT',
            'M2-BERT-8k': 'M2-BERT',
          },
          figureDigest: 'd410a183fc5289a40440',
        },
      ],
    },
    {
      anchor: 'S5.T3',
      digest: 'bc2ddce3d83d0c9028c1',
      rows: [2, 3, 5, 6],
      model: 0,
      score: 4,
      figureDigest: 'e73ca444bc92b76a3a89',
      names: {
        '2': 'BGE-Large-en-v1.5',
        '3': 'E5-Mistral-7B-Instruct',
        '5': 'jina-embeddings-v2-base-en',
        '6': 'text-embedding-ada-002',
      },
      settings: { '2': 'Fine-tuned, chunked', '3': 'chunked', '5': 'chunked', '6': 'chunked' },
      parameterCounts: { '2': 0.335, '3': 7.11, '5': 0.137 },
      metrics: { contextLength: 2 },
      supplements: [
        {
          anchor: 'A1.T13',
          digest: '3bd7e875da51d9b9deb4',
          rows: [4, 6, 8, 10],
          model: 0,
          metrics: {
            summScreenFD: 3,
            governmentReport: 4,
            qMSum: 5,
            qASPERTitle: 6,
            qASPERAbstract: 7,
            multiFieldQA: 8,
            '2WikiMQA': 9,
            passageRetrieval: 10,
            courtListenerHTML: 11,
            courtListenerText: 12,
            legalCaseReports: 13,
            stackOverflow: 14,
          },
          labels: {
            'BGE-Large Finetuned': 'BGE-Large Fine-tuned w. Chunks',
            'E5-Mistral': 'E5-Mistral w. Chunks',
            'Jina Embeds.': 'Jina Embeds. w. Chunks',
            'OpenAI Ada': 'OpenAI Ada w. Chunks',
          },
          figureDigest: 'd410a183fc5289a40440',
        },
      ],
    },
    { anchor: 'S5.T3', digest: 'bc2ddce3d83d0c9028c1', rows: [4], model: 0, score: 3, figureDigest: 'e73ca444bc92b76a3a89' },
    {
      anchor: 'S5.T3',
      digest: 'bc2ddce3d83d0c9028c1',
      rows: [1],
      model: 0,
      score: 4,
      figureDigest: 'e73ca444bc92b76a3a89',
      names: { '1': 'BGE-Large-en-v1.5' },
      setting: 'Zero-shot, chunked',
      parameterCounts: { '1': 0.335 },
      metrics: { contextLength: 2 },
    },
    {
      anchor: 'A1.T13',
      digest: '3bd7e875da51d9b9deb4',
      rows: [12, 13],
      model: 0,
      score: 15,
      figureDigest: 'd410a183fc5289a40440',
      names: { '13': 'Cohere Embed-English v3.0' },
      metrics: {
        summScreenFD: 3,
        governmentReport: 4,
        qMSum: 5,
        qASPERTitle: 6,
        qASPERAbstract: 7,
        multiFieldQA: 8,
        '2WikiMQA': 9,
        passageRetrieval: 10,
        courtListenerHTML: 11,
        courtListenerText: 12,
        legalCaseReports: 13,
        stackOverflow: 14,
        contextLength: 2,
      },
    },
    {
      anchor: 'S3.T1',
      digest: 'f718771cc573c6d84bd0',
      rows: [5],
      model: 1,
      score: 3,
      figureDigest: '64a2d389aff3cf8002dd',
      names: { '5': 'text-embedding-ada-002' },
      setting: 'Truncation to 2,048 tokens',
      metrics: { contextLength: 2 },
    },
    {
      anchor: 'S5.T3',
      digest: 'bc2ddce3d83d0c9028c1',
      rows: [11],
      model: 0,
      score: 3,
      figureDigest: 'e73ca444bc92b76a3a89',
      setting: 'OPL, 32,768 tokens',
      parameterCounts: { '11': 0.08 },
      metrics: { contextLength: 2 },
    },
  ],
};
const reviewed: Record<string, string> = {
  'A1.T13': '1ffa19b5f4185c0ec2cc00269d46f9f90f33186fe267d583d4c57bd453bf02a7',
  'S3.T1': '6e7c473b611d07dbcf65159e535a42ad5406168f5ccfc779a058701c5c65b37f',
  'S5.T3': 'd3d78117b40f7c18e7ea02b32d369e97123410fc3aedc95584b041bb779115c4',
};

const board: Leaderboard = {
  ...publishedArxiv(config),
  async fetch() {
    const paper = await paperHtml(board.feed);
    const tables = [];
    for (const match of paper.matchAll(/<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>([\s\S]*?)<\/figure>/gi)) {
      const anchor = match[1].match(/\bid="([^"]+)"/i)?.[1] ?? '';
      if (!Object.hasOwn(reviewed, anchor)) continue;
      if (createHash('sha256').update(match[0]).digest('hex') !== reviewed[anchor])
        throw new Error('Paper table changed: ' + anchor);
      tables.push(flattenFigure(match[0]));
    }
    return publishedRows(tables.join('\n'), config.blocks);
  },
};
export default board;
