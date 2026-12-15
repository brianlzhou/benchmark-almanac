import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'safim',
  paper: '2403.04814',
  terms:
    'Results from Table 15, Table 16, Table 3, Table 12, Table 13, Table 8, Table 9, Table 10 of arXiv:2403.04814. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 15 and 16 report the average pass@1 across all three completion tasks. Table 7 identifies the checkpoints.',
  parts: {
    block: { name: 'Algorithmic block', unit: '%', better: 'higher', group: 'Completion task' },
    control: { name: 'Control-flow expression', unit: '%', better: 'higher', group: 'Completion task' },
    api: { name: 'API call', unit: '%', better: 'higher', group: 'Completion task' },
    cpp: { name: 'C++', unit: '%', better: 'higher', group: 'Language' },
    java: { name: 'Java', unit: '%', better: 'higher', group: 'Language' },
    python: { name: 'Python', unit: '%', better: 'higher', group: 'Language' },
    csharp: { name: 'C#', unit: '%', better: 'higher', group: 'Language' },
  },
  stats: {
    noTruncation: { name: 'Block pass@1 without truncation', unit: '%', better: 'higher' },
    errorsWithout: { name: 'Block compile errors without truncation', unit: '%', better: 'lower' },
    errorsWith: { name: 'Block compile errors with truncation', unit: '%', better: 'lower' },
    controlNoTruncation: { name: 'Control-flow expression pass@1 without truncation', unit: '%', better: 'higher' },
    controlErrorsWithout: { name: 'Control-flow expression compile errors without truncation', unit: '%', better: 'lower' },
    controlErrorsWith: { name: 'Control-flow expression compile errors with truncation', unit: '%', better: 'lower' },
    apiNoTruncation: { name: 'API call pass@1 without truncation', unit: '%', better: 'higher' },
    apiErrorsWithout: { name: 'API call compile errors without truncation', unit: '%', better: 'lower' },
    apiErrorsWith: { name: 'API call compile errors with truncation', unit: '%', better: 'lower' },
    blockPromptL2R: { name: 'Algorithmic block pass@1, L2R prompt', unit: '%', better: 'higher' },
    blockPromptPSM: { name: 'Algorithmic block pass@1, PSM prompt', unit: '%', better: 'higher' },
    blockPromptSPM: { name: 'Algorithmic block pass@1, SPM prompt', unit: '%', better: 'higher' },
    blockPromptIPF: { name: 'Algorithmic block pass@1, IPF prompt', unit: '%', better: 'higher' },
    blockPrompt1S: { name: 'Algorithmic block pass@1, 1S prompt', unit: '%', better: 'higher' },
    controlPromptL2R: { name: 'Control-flow expression pass@1, L2R prompt', unit: '%', better: 'higher' },
    controlPromptPSM: { name: 'Control-flow expression pass@1, PSM prompt', unit: '%', better: 'higher' },
    controlPromptSPM: { name: 'Control-flow expression pass@1, SPM prompt', unit: '%', better: 'higher' },
    controlPromptIPF: { name: 'Control-flow expression pass@1, IPF prompt', unit: '%', better: 'higher' },
    controlPrompt1S: { name: 'Control-flow expression pass@1, 1S prompt', unit: '%', better: 'higher' },
    apiPromptL2R: { name: 'API call pass@1, L2R prompt', unit: '%', better: 'higher' },
    apiPromptPSM: { name: 'API call pass@1, PSM prompt', unit: '%', better: 'higher' },
    apiPromptSPM: { name: 'API call pass@1, SPM prompt', unit: '%', better: 'higher' },
    apiPromptIPF: { name: 'API call pass@1, IPF prompt', unit: '%', better: 'higher' },
    apiPrompt1S: { name: 'API call pass@1, 1S prompt', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'A1.T15',
      digest: '509f00da041091b73bb8',
      rows: [1, 2, 6, 8, 10, 11, 12, 15],
      model: 0,
      score: 4,
      figureDigest: '53a12b3e60aaed33fdd8',
      names: {
        '1': 'gpt-3.5-turbo-0301',
        '2': 'gpt-4-1106-preview',
        '6': 'codegen-16B-multi',
        '8': 'incoder-6B',
        '10': 'CodeLlama-13b-hf',
        '11': 'CodeLlama-34b-hf',
        '12': 'starcoderbase',
        '15': 'deepseek-coder-33b-base',
      },
      weightRows: { '1': false, '2': false, '6': true, '8': true, '10': true, '11': true, '12': true, '15': true },
      metrics: { block: 1, control: 2, api: 3 },
      supplements: [
        {
          anchor: 'A1.T16',
          digest: 'd22822d2d8b098ea4a8e',
          rows: [1, 2, 6, 8, 10, 11, 12, 15],
          model: 0,
          metrics: { cpp: 1, java: 2, python: 3, csharp: 4 },
          figureDigest: 'a1e4025678f7401fae9d',
        },
        {
          anchor: 'S6.T3',
          digest: 'fef76970ed89510d3855',
          rows: [2, 3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { noTruncation: 1, errorsWithout: 2, errorsWith: 4 },
          figureDigest: '83b4fdac2e0891423204',
        },
        {
          anchor: 'A1.T12',
          digest: 'b04621dcdf2c59ffd78d',
          rows: [2, 3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { controlNoTruncation: 1, controlErrorsWithout: 2, controlErrorsWith: 4 },
          figureDigest: '9a4b1564cb9030498abd',
        },
        {
          anchor: 'A1.T13',
          digest: 'f505a6a504cfbfae4c7c',
          rows: [2, 3, 4, 5, 6, 7, 8, 9],
          model: 0,
          metrics: { apiNoTruncation: 1, apiErrorsWithout: 2, apiErrorsWith: 4 },
          figureDigest: '699e93a0813a8893eb4e',
        },
        {
          anchor: 'A1.T8',
          digest: '5ef1645960ac4e11f5ef',
          rows: [1, 2, 6, 8, 10, 11, 12, 15],
          model: 0,
          metrics: { blockPromptL2R: 1, blockPromptPSM: 2, blockPromptSPM: 3, blockPromptIPF: 4, blockPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: '75edf432e41ab9c6e2eb',
        },
        {
          anchor: 'A1.T9',
          digest: 'f0064bfb367a58aced85',
          rows: [1, 2, 6, 8, 10, 11, 12, 15],
          model: 0,
          metrics: { controlPromptL2R: 1, controlPromptPSM: 2, controlPromptSPM: 3, controlPromptIPF: 4, controlPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: 'ec39837b5d65ba6301f5',
        },
        {
          anchor: 'A1.T10',
          digest: '0e51a21b9e66a6cd0eea',
          rows: [1, 2, 6, 8, 10, 11, 12, 15],
          model: 0,
          metrics: { apiPromptL2R: 1, apiPromptPSM: 2, apiPromptSPM: 3, apiPromptIPF: 4, apiPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: '5e440441b5b3a5298cba',
        },
      ],
    },
    {
      anchor: 'A1.T15',
      digest: '509f00da041091b73bb8',
      rows: [3, 4, 5, 7, 9, 13, 14],
      model: 0,
      score: 4,
      figureDigest: '53a12b3e60aaed33fdd8',
      names: {
        '3': 'codegen-350M-multi',
        '4': 'codegen-2B-multi',
        '5': 'codegen-6B-multi',
        '7': 'incoder-1B',
        '9': 'CodeLlama-7b-hf',
        '13': 'deepseek-coder-1.3b-base',
        '14': 'deepseek-coder-6.7b-base',
      },
      weightRows: { '3': true, '4': true, '5': true, '7': true, '9': true, '13': true, '14': true },
      metrics: { block: 1, control: 2, api: 3 },
      supplements: [
        {
          anchor: 'A1.T16',
          digest: 'd22822d2d8b098ea4a8e',
          rows: [3, 4, 5, 7, 9, 13, 14],
          model: 0,
          metrics: { cpp: 1, java: 2, python: 3, csharp: 4 },
          figureDigest: 'a1e4025678f7401fae9d',
        },
        {
          anchor: 'A1.T8',
          digest: '5ef1645960ac4e11f5ef',
          rows: [3, 4, 5, 7, 9, 13, 14],
          model: 0,
          metrics: { blockPromptL2R: 1, blockPromptPSM: 2, blockPromptSPM: 3, blockPromptIPF: 4, blockPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: '75edf432e41ab9c6e2eb',
        },
        {
          anchor: 'A1.T9',
          digest: 'f0064bfb367a58aced85',
          rows: [3, 4, 5, 7, 9, 13, 14],
          model: 0,
          metrics: { controlPromptL2R: 1, controlPromptPSM: 2, controlPromptSPM: 3, controlPromptIPF: 4, controlPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: 'ec39837b5d65ba6301f5',
        },
        {
          anchor: 'A1.T10',
          digest: '0e51a21b9e66a6cd0eea',
          rows: [3, 4, 5, 7, 9, 13, 14],
          model: 0,
          metrics: { apiPromptL2R: 1, apiPromptPSM: 2, apiPromptSPM: 3, apiPromptIPF: 4, apiPrompt1S: 5 },
          labels: { 'GPT-4 ( > 220B)': 'GPT-4' },
          figureDigest: '5e440441b5b3a5298cba',
        },
      ],
    },
    {
      anchor: 'A1.T15',
      digest: '509f00da041091b73bb8',
      rows: [16, 17, 18, 19, 20, 21, 22, 23],
      model: 0,
      score: 4,
      figureDigest: '53a12b3e60aaed33fdd8',
      names: {
        '16': 'Mixtral-8x7B-v0.1',
        '17': 'phi-1_5',
        '18': 'phi-2',
        '19': 'WizardCoder-1B-V1.0',
        '20': 'WizardCoder-3B-V1.0',
        '21': 'WizardCoder-15B-V1.0',
        '22': 'WizardCoder-33B-V1.1',
        '23': 'Magicoder-S-DS-6.7B',
      },
      weightRows: { '16': true, '17': true, '18': true, '19': true, '20': true, '21': true, '22': true, '23': true },
      metrics: { block: 1, control: 2, api: 3 },
      supplements: [
        {
          anchor: 'A1.T16',
          digest: 'd22822d2d8b098ea4a8e',
          rows: [16, 17, 18, 19, 20, 21, 22, 23],
          model: 0,
          metrics: { cpp: 1, java: 2, python: 3, csharp: 4 },
          figureDigest: 'a1e4025678f7401fae9d',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const identities: Record<
  string,
  { url: string; model: string; paper: boolean; cutoff: number; params: number; protocol?: string }
> = {
  'Qwen2.5-Coder-32B': {
    url: 'https://huggingface.co/Qwen/Qwen2.5-Coder-32B',
    model: 'Qwen2.5-Coder-32B',
    paper: false,
    cutoff: 202402,
    params: 31985308672,
  },
  'DeepSeek-Coder-33B': {
    url: 'https://huggingface.co/deepseek-ai/deepseek-coder-33b-base',
    model: 'deepseek-coder-33b-base',
    paper: true,
    cutoff: 202302,
    params: 33342991360,
    protocol: 'Block, control and API prompts PSM, PSM, PSM, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'WizardCoder-33B': {
    url: 'https://huggingface.co/WizardLM/WizardCoder-33B-V1.1',
    model: 'WizardCoder-33B-V1.1',
    paper: true,
    cutoff: 202302,
    params: 33342991360,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'DeepSeek-Coder-6.7B': {
    url: 'https://huggingface.co/deepseek-ai/deepseek-coder-6.7b-base',
    model: 'deepseek-coder-6.7b-base',
    paper: true,
    cutoff: 202302,
    params: 6740512768,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'MagicCoder-S-DS-6.7B': {
    url: 'https://huggingface.co/ise-uiuc/Magicoder-S-DS-6.7B',
    model: 'Magicoder-S-DS-6.7B',
    paper: true,
    cutoff: 202302,
    params: 6740512768,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  StarCoder: {
    url: 'https://huggingface.co/bigcode/starcoderbase',
    model: 'starcoderbase',
    paper: true,
    cutoff: 202203,
    params: 15819446272,
    protocol: 'Block, control and API prompts SPM, PSM, PSM, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'WizardCoder-15B': {
    url: 'https://huggingface.co/WizardLM/WizardCoder-15B-V1.0',
    model: 'WizardCoder-15B-V1.0',
    paper: true,
    cutoff: 202203,
    params: 15819458560,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'GPT-4': {
    url: 'https://platform.openai.com/docs/models',
    model: 'gpt-4-1106-preview',
    paper: true,
    cutoff: 202109,
    params: 220000000000,
    protocol: 'Block, control and API prompts 1S, 1S, 1S, syntax-aware truncation',
  },
  'CodeLLaMa-13B': {
    url: 'https://huggingface.co/codellama/CodeLlama-13b-hf',
    model: 'CodeLlama-13b-hf',
    paper: true,
    cutoff: 202207,
    params: 13016028160,
    protocol: 'Block, control and API prompts SPM, SPM, SPM, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'DeepSeek-Coder-1.3B': {
    url: 'https://huggingface.co/deepseek-ai/deepseek-coder-1.3b-base',
    model: 'deepseek-coder-1.3b-base',
    paper: true,
    cutoff: 202302,
    params: 1346471936,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeLLaMa-34B': {
    url: 'https://huggingface.co/codellama/CodeLlama-34b-hf',
    model: 'CodeLlama-34b-hf',
    paper: true,
    cutoff: 202207,
    params: 33743970304,
    protocol: 'Block, control and API prompts SPM, SPM, IPF, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'WizardCoder-3B': {
    url: 'https://huggingface.co/WizardLM/WizardCoder-3B-V1.0',
    model: 'WizardCoder-3B-V1.0',
    paper: true,
    cutoff: 202203,
    params: 3181728768,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'Mixtral-8x7B': {
    url: 'https://huggingface.co/mistralai/Mixtral-8x7B-v0.1',
    model: 'Mixtral-8x7B-v0.1',
    paper: true,
    cutoff: 202309,
    params: 46702792704,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeLLaMa-7B': {
    url: 'https://huggingface.co/codellama/CodeLlama-7b-hf',
    model: 'CodeLlama-7b-hf',
    paper: true,
    cutoff: 202207,
    params: 6738546688,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'WizardCoder-1B': {
    url: 'https://huggingface.co/WizardLM/WizardCoder-1B-V1.0',
    model: 'WizardCoder-1B-V1.0',
    paper: true,
    cutoff: 202203,
    params: 1237874688,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'GPT-3.5': {
    url: 'https://platform.openai.com/docs/models',
    model: 'gpt-3.5-turbo-0301',
    paper: true,
    cutoff: 202109,
    params: 175000000000,
    protocol: 'Block, control and API prompts 1S, 1S, 1S, syntax-aware truncation',
  },
  'InCoder-6B': {
    url: 'https://huggingface.co/facebook/incoder-6B',
    model: 'incoder-6B',
    paper: true,
    cutoff: 202203,
    params: 6858006528,
    protocol: 'Block, control and API prompts PSM, PSM, PSM, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeGen-16B': {
    url: 'https://huggingface.co/Salesforce/codegen-16B-multi',
    model: 'codegen-16B-multi',
    paper: true,
    cutoff: 202110,
    params: 16032155648,
    protocol: 'Block, control and API prompts SPM, SPM, SPM, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeGen-2B': {
    url: 'https://huggingface.co/Salesforce/codegen-2B-multi',
    model: 'codegen-2B-multi',
    paper: true,
    cutoff: 202110,
    params: 2779356160,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'InCoder-1B': {
    url: 'https://huggingface.co/facebook/incoder-1B',
    model: 'incoder-1B',
    paper: true,
    cutoff: 202203,
    params: 1415524352,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeGen-6B': {
    url: 'https://huggingface.co/Salesforce/codegen-6B-multi',
    model: 'codegen-6B-multi',
    paper: true,
    cutoff: 202110,
    params: 7064213504,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'Phi-2 (2.7B)': {
    url: 'https://huggingface.co/microsoft/phi-2',
    model: 'phi-2',
    paper: true,
    cutoff: 202203,
    params: 2779683840,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'Phi-1.5 (1.3B)': {
    url: 'https://huggingface.co/microsoft/phi-1_5',
    model: 'phi-1_5',
    paper: true,
    cutoff: 202203,
    params: 1418270720,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
  'CodeGen-350M': {
    url: 'https://huggingface.co/Salesforce/codegen-350M-multi',
    model: 'codegen-350M-multi',
    paper: true,
    cutoff: 202110,
    params: 356712448,
    protocol: 'Selected prompt, top-p 0.95, temperature 0.2, syntax-aware truncation',
  },
};
const pct = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
const agrees = (v: number, printed: number | undefined) => printed !== undefined && v.toFixed(1) === printed.toFixed(1);

// The live scores include more decimals than the paper. Join by the model's
// exact name and URL, then require all four scores to agree at printed precision.
const board: Leaderboard = {
  ...{
    benchmark: 'safim',
    url: 'https://safimbenchmark.com/',
    feed: 'https://safimbenchmark.com/api/leaderboard',
    terms:
      'The SAFIM project publishes these results in its public leaderboard API. Results from Table 15, Table 16, Table 3, Table 12, Table 13, Table 8, Table 9, Table 10 of arXiv:2403.04814. The paper lists the arXiv.org perpetual non-exclusive license. Tables 1, 7, 11 and 14 give model names, prompts and training details.',
    headline:
      'The official SAFIM average gives equal weight to pass@1 on three completion tasks. The paper adds prompt comparisons, truncation results and language scores for matching models. Each prompt comparison covers a single task.',
    parts: {
      block: { name: 'Algorithmic block', unit: '%', better: 'higher', group: 'Completion task' },
      control: { name: 'Control-flow expression', unit: '%', better: 'higher', group: 'Completion task' },
      api: { name: 'API call', unit: '%', better: 'higher', group: 'Completion task' },
      cpp: { name: 'C++', unit: '%', better: 'higher', group: 'Language' },
      java: { name: 'Java', unit: '%', better: 'higher', group: 'Language' },
      python: { name: 'Python', unit: '%', better: 'higher', group: 'Language' },
      csharp: { name: 'C#', unit: '%', better: 'higher', group: 'Language' },
    },
    stats: {
      noTruncation: { name: 'Block pass@1 without truncation', unit: '%', better: 'higher' },
      errorsWithout: { name: 'Block compile errors without truncation', unit: '%', better: 'lower' },
      errorsWith: { name: 'Block compile errors with truncation', unit: '%', better: 'lower' },
      controlNoTruncation: { name: 'Control-flow expression pass@1 without truncation', unit: '%', better: 'higher' },
      controlErrorsWithout: { name: 'Control-flow expression compile errors without truncation', unit: '%', better: 'lower' },
      controlErrorsWith: { name: 'Control-flow expression compile errors with truncation', unit: '%', better: 'lower' },
      apiNoTruncation: { name: 'API call pass@1 without truncation', unit: '%', better: 'higher' },
      apiErrorsWithout: { name: 'API call compile errors without truncation', unit: '%', better: 'lower' },
      apiErrorsWith: { name: 'API call compile errors with truncation', unit: '%', better: 'lower' },
      blockPromptL2R: { name: 'Algorithmic block pass@1, L2R prompt', unit: '%', better: 'higher' },
      blockPromptPSM: { name: 'Algorithmic block pass@1, PSM prompt', unit: '%', better: 'higher' },
      blockPromptSPM: { name: 'Algorithmic block pass@1, SPM prompt', unit: '%', better: 'higher' },
      blockPromptIPF: { name: 'Algorithmic block pass@1, IPF prompt', unit: '%', better: 'higher' },
      blockPrompt1S: { name: 'Algorithmic block pass@1, 1S prompt', unit: '%', better: 'higher' },
      controlPromptL2R: { name: 'Control-flow expression pass@1, L2R prompt', unit: '%', better: 'higher' },
      controlPromptPSM: { name: 'Control-flow expression pass@1, PSM prompt', unit: '%', better: 'higher' },
      controlPromptSPM: { name: 'Control-flow expression pass@1, SPM prompt', unit: '%', better: 'higher' },
      controlPromptIPF: { name: 'Control-flow expression pass@1, IPF prompt', unit: '%', better: 'higher' },
      controlPrompt1S: { name: 'Control-flow expression pass@1, 1S prompt', unit: '%', better: 'higher' },
      apiPromptL2R: { name: 'API call pass@1, L2R prompt', unit: '%', better: 'higher' },
      apiPromptPSM: { name: 'API call pass@1, PSM prompt', unit: '%', better: 'higher' },
      apiPromptSPM: { name: 'API call pass@1, SPM prompt', unit: '%', better: 'higher' },
      apiPromptIPF: { name: 'API call pass@1, IPF prompt', unit: '%', better: 'higher' },
      apiPrompt1S: { name: 'API call pass@1, 1S prompt', unit: '%', better: 'higher' },
      gpt4MinimumSize: { name: 'GPT-4 size, reported lower bound', unit: 'billions' },
    },
  },
  async fetch() {
    const data: unknown = JSON.parse(await fetchText(board.feed));
    if (!Array.isArray(data) || data.length < Object.keys(identities).length) throw Error('Missing SAFIM results');
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'b68656600bfe14b34d394ae60d03d805d04fe6b907d9841f7e2c64f8d5aae0e8'
    )
      throw Error('Review the revised SAFIM tables and checkpoint names');
    const supplement = publishedRows(html, source.blocks);
    const byModel = new Map(supplement.map((r) => [r.model, r]));
    if (byModel.size !== 23) throw Error('Unexpected SAFIM supplement');
    const seen = new Set<string>(),
      newModels = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error('Invalid SAFIM entry');
      const { name, url, params, cutoff, average, block, control, api } = item;
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        name.trim() !== name ||
        seen.has(name) ||
        !Number.isSafeInteger(params) ||
        params <= 0 ||
        typeof url !== 'string' ||
        !/^https:\/\/[^\s]+$/.test(url) ||
        !Number.isSafeInteger(cutoff) ||
        cutoff < 190001 ||
        cutoff > 999912 ||
        cutoff % 100 < 1 ||
        cutoff % 100 > 12 ||
        !pct(average) ||
        !pct(block) ||
        !pct(control) ||
        !pct(api) ||
        Math.abs((block + control + api) / 3 - average) > 1e-8
      )
        throw Error('Invalid or duplicate SAFIM score');
      seen.add(name);
      const id = Object.hasOwn(identities, name) ? identities[name] : undefined;
      if (id && (url !== id.url || params !== id.params || cutoff !== id.cutoff))
        throw Error('Changed SAFIM checkpoint or training details: ' + name);
      if (!id) {
        // Permit new, explicitly identified checkpoints without inheriting a paper row.
        if (
          !/^https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+$/.test(url) ||
          Object.values(identities).some((i) => i.url === url) ||
          newModels.has(url)
        )
          throw Error('Review the new SAFIM model identity: ' + name);
        newModels.add(url);
      }
      const model = id?.model ?? name + ' (SAFIM, ' + url.slice('https://huggingface.co/'.length) + ')';
      const ref = id?.paper ? byModel.get(model) : undefined;
      if (
        id?.paper &&
        (!ref ||
          !agrees(average, ref.score) ||
          !agrees(block, ref.metrics?.block) ||
          !agrees(control, ref.metrics?.control) ||
          !agrees(api, ref.metrics?.api))
      )
        throw Error('The SAFIM paper and live results disagree for ' + name);
      const metrics: Record<string, number> = { ...ref?.metrics, block, control, api };
      const cutoffDate = String(cutoff).slice(0, 4) + '-' + String(cutoff).slice(4);
      const qualifier = ['InCoder-1B', 'InCoder-6B', 'Mixtral-8x7B'].includes(name) ? ' no later than ' : ' ';
      const setting = (id?.protocol ? id.protocol + ', ' : '') + 'data cutoff' + qualifier + cutoffDate;
      const row: LeaderboardRow = { model, score: average, setting, metrics };
      if (id?.paper) row.open = ref?.open;
      if (name === 'GPT-4') metrics.gpt4MinimumSize = params / 1e9;
      else row.params = params / 1e9;
      rows.push(row);
    }
    if (Object.keys(identities).some((k) => !seen.has(k))) throw Error('A reviewed SAFIM checkpoint disappeared');
    return rows;
  },
};
export default board;
