import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'simpletom',
  paper: '2410.13648',
  terms: 'Results from Table 2, Table 5, Table 11, Table 6, Table 7 of arXiv:2410.13648. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports average accuracy across three question types with 95% Wald intervals. Each type has 1,147 questions. Tables 5–7 report averages with interventions. Table 11 supplies additional intervals for individual question types.',
  parts: {
    state: { name: 'Mental state', unit: '%', better: 'higher', group: 'Question type' },
    behavior: { name: 'Behavior prediction', unit: '%', better: 'higher', group: 'Question type' },
    judgment: { name: 'Behavior judgment', unit: '%', better: 'higher', group: 'Question type' },
  },
  stats: {
    stateCI: { name: 'Mental state 95% interval half-width (percentage points)', unit: 'score' },
    behaviorCI: { name: 'Behavior prediction 95% interval half-width (percentage points)', unit: 'score' },
    judgmentCI: { name: 'Behavior judgment 95% interval half-width (percentage points)', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '0f43b64b0e6bf2b2ca91',
      rows: [2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24],
      model: 0,
      score: 4,
      figureDigest: 'c0bbc8a686facfd4f416',
      names: {
        '2': 'gpt-3.5-turbo-1106',
        '3': 'Qwen2.5-7B-Instruct',
        '4': 'claude-3-haiku-20240307',
        '5': 'Ministral-8B-Instruct-2410',
        '7': 'Llama-3.2-3B-Instruct',
        '8': 'gpt-4o-mini-2024-07-18',
        '9': 'gpt-4o-2024-05-13',
        '10': 'Llama-3.2-1B-Instruct',
        '11': 'Llama-3.1-405B-Instruct-Turbo',
        '12': 'claude-3-opus-20240229',
        '13': 'gpt-4-0125-preview',
        '14': 'Llama-3.1-8B-Instruct-Turbo',
        '15': 'claude-3-5-sonnet-20240620',
        '16': 'gpt-4.5-preview-2025-02-27',
        '18': 'o1-mini-2024-09-12',
        '19': 'o1-2024-12-17',
        '20': 'o1-2024-12-17',
        '21': 'o3-mini-2025-01-31',
        '22': 'gpt-5-2025-08-07',
        '23': 'DeepSeek-R1 (snapshot unspecified)',
        '24': 'o1-preview-2024-09-12',
      },
      setting: 'No intervention',
      low: [4, 1, 'ciLow'],
      high: [4, 1, 'ciHigh'],
      settings: { '20': 'No intervention, high reasoning effort', '22': 'No intervention, temperature 1' },
      parameterCounts: { '3': 7, '5': 8, '7': 3, '10': 1, '11': 405, '14': 8 },
      metrics: {
        state: 1,
        behavior: 2,
        judgment: 3,
        stateCI: [1, 1, 'std'],
        behaviorCI: [2, 1, 'std'],
        judgmentCI: [3, 1, 'std'],
      },
    },
    {
      anchor: 'A6.T5',
      digest: '16aca8ca00e1b82fe646',
      rows: [2, 3, 4, 7, 8],
      model: 0,
      score: 7,
      figureDigest: 'eb3716b783da06eb6bd2',
      names: {
        '2': 'gpt-3.5-turbo-1106',
        '3': 'Llama-3.1-8B-Instruct-Turbo',
        '4': 'claude-3-haiku-20240307',
        '7': 'claude-3-opus-20240229',
        '8': 'gpt-4-0125-preview',
      },
      setting: 'Mental state reminder',
      parameterCounts: { '3': 8 },
      metrics: { state: 1, behavior: 3, judgment: 5 },
    },
    {
      anchor: 'A6.T5',
      digest: '16aca8ca00e1b82fe646',
      rows: [5, 6, 9],
      model: 0,
      score: 7,
      figureDigest: 'eb3716b783da06eb6bd2',
      names: { '5': 'Llama-3.1-405B-Instruct-Turbo', '6': 'gpt-4o-2024-05-13', '9': 'claude-3-5-sonnet-20240620' },
      setting: 'Mental state reminder',
      parameterCounts: { '5': 405 },
      metrics: { state: 1, behavior: 3, judgment: 5 },
      supplements: [
        {
          anchor: 'A17.T11',
          digest: '662e34c9fa4eb11f9180',
          rows: [3, 2, 4],
          model: 0,
          metrics: { stateCI: [1, 1, 'std'], behaviorCI: [3, 1, 'std'], judgmentCI: [7, 1, 'std'] },
          figureDigest: 'fac2ecfb1faa6342bcc7',
        },
      ],
    },
    {
      anchor: 'A6.T6',
      digest: '4423ba351f8fe854e8f7',
      rows: [2, 3, 4],
      model: 0,
      score: 9,
      figureDigest: '5d42e927356b2cef8225',
      names: { '2': 'gpt-4o-2024-05-13', '3': 'Llama-3.1-405B-Instruct-Turbo', '4': 'claude-3-5-sonnet-20240620' },
      setting: 'System guidance (SysP)',
      parameterCounts: { '3': 405 },
      metrics: { state: 1, behavior: 3, judgment: 6 },
      supplements: [
        {
          anchor: 'A17.T11',
          digest: '662e34c9fa4eb11f9180',
          rows: [2, 3, 4],
          model: 0,
          metrics: { stateCI: [1, 1, 'std'], behaviorCI: [4, 1, 'std'], judgmentCI: [8, 1, 'std'] },
          figureDigest: 'fac2ecfb1faa6342bcc7',
        },
      ],
    },
    {
      anchor: 'A6.T6',
      digest: '4423ba351f8fe854e8f7',
      rows: [2, 3, 4],
      model: 0,
      score: 10,
      figureDigest: '5d42e927356b2cef8225',
      names: { '2': 'gpt-4o-2024-05-13', '3': 'Llama-3.1-405B-Instruct-Turbo', '4': 'claude-3-5-sonnet-20240620' },
      setting: 'Explicit system guidance (SysP*)',
      parameterCounts: { '3': 405 },
      metrics: { state: 1, behavior: 4, judgment: 7 },
    },
    {
      anchor: 'A6.T7',
      digest: '6d1139ff84e6c7cd96ce',
      rows: [3, 4, 5],
      model: 0,
      score: 10,
      figureDigest: '3a89d85c9304f9fef69e',
      names: { '3': 'Llama-3.1-405B-Instruct-Turbo', '4': 'gpt-4o-2024-05-13', '5': 'claude-3-5-sonnet-20240620' },
      setting: 'Specific chain of thought (CoT*)',
      parameterCounts: { '3': 405 },
      metrics: { state: 1, behavior: 4, judgment: 8 },
    },
    {
      anchor: 'A6.T7',
      digest: '6d1139ff84e6c7cd96ce',
      rows: [3, 4, 5],
      model: 0,
      score: 11,
      figureDigest: '3a89d85c9304f9fef69e',
      names: { '3': 'Llama-3.1-405B-Instruct-Turbo', '4': 'gpt-4o-2024-05-13', '5': 'claude-3-5-sonnet-20240620' },
      setting: 'Specific chain of thought (CoT*) with mental state reminder',
      parameterCounts: { '3': 405 },
      metrics: { state: 1, behavior: 5, judgment: 9 },
    },
  ],
};
const board = publishedArxiv(spec);
board.fetch = async () => {
  let html = await paperHtml(board.feed);
  // Keep 95% confidence half-widths that appear in superscripts.
  {
    let matched = 0;
    html = html.replace(
      /<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>[\s\S]*?<\/figure>/gi,
      (figure: string, attrs: string) => {
        if (attrs.match(/\bid="([^"]+)"/i)?.[1] !== 'S5.T2') return figure;
        if (
          createHash('sha256').update(figure).digest('hex') !==
          '84b1d516774d63ac39c2cb43bb7cffd80e127db612f29bcb3422e2647bd589cd'
        )
          throw new Error('Changed paper figure: S5.T2');
        matched++;
        return figure.replace(/<sup\b[^>]*class="ltx_sup"><span\b[^>]*>(±\d+\.\d+)<\/span><\/sup>/g, ' $1');
      },
    );
    if (matched !== 1) throw new Error('Missing or repeated paper figure: S5.T2');
  }
  // Read the parentheses around the printed 95% confidence half-widths.
  {
    let matched = 0;
    html = html.replace(
      /<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>[\s\S]*?<\/figure>/gi,
      (figure: string, attrs: string) => {
        if (attrs.match(/\bid="([^"]+)"/i)?.[1] !== 'A17.T11') return figure;
        if (
          createHash('sha256').update(figure).digest('hex') !==
          '55dc996f0528e714ed47a43e16dd624971391da78b56e92ea5f47f96c290d4e8'
        )
          throw new Error('Changed paper figure: A17.T11');
        matched++;
        return figure.replace(
          /\((<math\b[^>]*alttext="\\pm"[^>]*><semantics><mo>±<\/mo><annotation\b[^>]*>\\pm<\/annotation><\/semantics><\/math>\d+\.\d+)\)/g,
          '$1',
        );
      },
    );
    if (matched !== 1) throw new Error('Missing or repeated paper figure: A17.T11');
  }
  return publishedRows(html, spec.blocks);
};
export default board;
