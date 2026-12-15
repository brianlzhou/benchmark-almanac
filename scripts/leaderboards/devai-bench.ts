import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

const spec: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'devai-bench',
  paper: '2410.10934',
  terms: 'Results from Table 2, Table 1, Table 3 of arXiv:2410.10934. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the share of 55 projects where three experts agreed that the system met every requirement. The authors allow 1,800 seconds per project. Table 1 reports average resource use. Table 3 compares automated judgments with the human consensus.',
  costPer: 'task',
  harnesses: 'system',
  stats: {
    independent: { name: 'Independent requirements met', unit: '%', better: 'higher' },
    dependent: { name: 'Requirements met with dependencies', unit: '%', better: 'higher' },
    selfTermination: { name: 'Self-termination', unit: '%' },
    duration: { name: 'Average time per task', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Average input tokens per task', unit: 'count', better: 'lower' },
    codeFiles: { name: 'Average saved code files', unit: 'count' },
    codeLines: { name: 'Average saved code lines', unit: 'count' },
    savedFiles: { name: 'Average saved files', unit: 'count' },
    llmBlackIndependent: { name: 'Black-box LLM judge, independent requirements met', unit: '%', better: 'higher' },
    llmBlackIndependentShift: {
      name: 'Black-box LLM judge, independent requirements met shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    llmBlackDependent: { name: 'Black-box LLM judge, requirements met with dependencies', unit: '%', better: 'higher' },
    llmBlackDependentShift: {
      name: 'Black-box LLM judge, requirements met with dependencies shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    llmBlackSolved: { name: 'Black-box LLM judge, task solve rate', unit: '%', better: 'higher' },
    llmBlackSolvedShift: {
      name: 'Black-box LLM judge, task solve rate shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentBlackIndependent: { name: 'Black-box agent judge, independent requirements met', unit: '%', better: 'higher' },
    agentBlackIndependentShift: {
      name: 'Black-box agent judge, independent requirements met shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentBlackDependent: { name: 'Black-box agent judge, requirements met with dependencies', unit: '%', better: 'higher' },
    agentBlackDependentShift: {
      name: 'Black-box agent judge, requirements met with dependencies shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentBlackSolved: { name: 'Black-box agent judge, task solve rate', unit: '%', better: 'higher' },
    agentBlackSolvedShift: {
      name: 'Black-box agent judge, task solve rate shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    llmGrayIndependent: { name: 'Gray-box LLM judge, independent requirements met', unit: '%', better: 'higher' },
    llmGrayIndependentShift: {
      name: 'Gray-box LLM judge, independent requirements met shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    llmGrayDependent: { name: 'Gray-box LLM judge, requirements met with dependencies', unit: '%', better: 'higher' },
    llmGrayDependentShift: {
      name: 'Gray-box LLM judge, requirements met with dependencies shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    llmGraySolved: { name: 'Gray-box LLM judge, task solve rate', unit: '%', better: 'higher' },
    llmGraySolvedShift: {
      name: 'Gray-box LLM judge, task solve rate shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentGrayIndependent: { name: 'Gray-box agent judge, independent requirements met', unit: '%', better: 'higher' },
    agentGrayIndependentShift: {
      name: 'Gray-box agent judge, independent requirements met shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentGrayDependent: { name: 'Gray-box agent judge, requirements met with dependencies', unit: '%', better: 'higher' },
    agentGrayDependentShift: {
      name: 'Gray-box agent judge, requirements met with dependencies shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
    agentGraySolved: { name: 'Gray-box agent judge, task solve rate', unit: '%', better: 'higher' },
    agentGraySolvedShift: {
      name: 'Gray-box agent judge, task solve rate shift (percentage points)',
      unit: 'score',
      better: 'lower',
    },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '8f57adc866a81f36f6fb',
      rows: [1, 2, 3],
      model: 0,
      score: 5,
      figureDigest: '633b0b76dd6173748c3b',
      transpose: true,
      names: { '1': 'gpt-4o-2024-05-13', '2': 'gpt-4o-2024-05-13', '3': 'gpt-4o-2024-05-13' },
      setting: '1,800 seconds per project',
      harnessNames: { '1': 'MetaGPT Data Interpreter', '2': 'GPT-Pilot 0.2.13', '3': 'OpenHands CodeAct v1.9' },
      metrics: { independent: 2, dependent: 3, selfTermination: 4 },
      supplements: [
        {
          anchor: 'S2.T1',
          digest: 'bea67da3769e37880024',
          rows: [1, 2, 3],
          model: 0,
          metrics: { duration: [4, 1, 'seconds'], inputTokens: 5, codeFiles: 7, codeLines: 8, savedFiles: 9 },
          transpose: true,
          cost: 3,
          tokens: 6,
          figureDigest: '127ee07583a794d3ba5f',
        },
        {
          anchor: 'S3.T3',
          digest: '970f90038e21623ea488',
          rows: [1, 2, 3],
          model: 0,
          metrics: {
            llmBlackIndependent: 2,
            llmBlackIndependentShift: [2, 1, 'parentheses'],
            llmBlackDependent: 3,
            llmBlackDependentShift: [3, 1, 'parentheses'],
            llmBlackSolved: 4,
            llmBlackSolvedShift: [4, 1, 'parentheses'],
            agentBlackIndependent: 7,
            agentBlackIndependentShift: [7, 1, 'parentheses'],
            agentBlackDependent: 8,
            agentBlackDependentShift: [8, 1, 'parentheses'],
            agentBlackSolved: 9,
            agentBlackSolvedShift: [9, 1, 'parentheses'],
            llmGrayIndependent: 12,
            llmGrayIndependentShift: [12, 1, 'parentheses'],
            llmGrayDependent: 13,
            llmGrayDependentShift: [13, 1, 'parentheses'],
            llmGraySolved: 14,
            llmGraySolvedShift: [14, 1, 'parentheses'],
            agentGrayIndependent: 17,
            agentGrayIndependentShift: [17, 1, 'parentheses'],
            agentGrayDependent: 18,
            agentGrayDependentShift: [18, 1, 'parentheses'],
            agentGraySolved: 19,
            agentGraySolvedShift: [19, 1, 'parentheses'],
          },
          transpose: true,
          figureDigest: '37a35c621d1fa91b0228',
        },
      ],
    },
  ],
};
const board = publishedArxiv(spec);
board.fetch = async () => {
  let html = await paperHtml(board.feed);
  // Keep each absolute judge shift in parentheses as a percentage-point value.
  {
    let matched = 0;
    html = html.replace(
      /<figure\b([^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*)>[\s\S]*?<\/figure>/gi,
      (figure: string, attrs: string) => {
        if (attrs.match(/\bid="([^"]+)"/i)?.[1] !== 'S3.T3') return figure;
        if (
          createHash('sha256').update(figure).digest('hex') !==
          '0ea0cdd5d5512bee67904d695e9e94526cb55a8d776841f6631094a0c13820dc'
        )
          throw new Error('Changed paper figure: S3.T3');
        matched++;
        return figure.replace(/% \(<span\b[^>]*>([0-9.]+)%<\/span>\)/g, '% ($1)');
      },
    );
    if (matched !== 1) throw new Error('Missing or repeated paper figure: S3.T3');
  }
  return publishedRows(html, spec.blocks);
};
export default board;
