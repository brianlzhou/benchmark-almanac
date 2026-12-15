// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { fetchText } from '../lib/util.ts';
import type { LeaderboardRow } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'mediconfusion',
  paper: '2409.15477',
  terms:
    'Results from Table 1, Table 2, Table 4, Table 7, Table 9, Table 10 of arXiv:2409.15477. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Set accuracy requires both images in a pair to be answered correctly. Tables 1 and 2 show the best scores by model and category. Tables 4, 7, 9 and 10 add prompt, embedding and sampling experiments. The project leaderboard adds three models.',
  parts: {
    cerebral: { name: 'Cerebral', unit: '%', better: 'higher' },
    vascular: { name: 'Vascular', unit: '%', better: 'higher' },
    headAndNeck: { name: 'Head and neck', unit: '%', better: 'higher' },
    spinal: { name: 'Spinal', unit: '%', better: 'higher' },
    musculoskeletal: { name: 'Musculoskeletal', unit: '%', better: 'higher' },
    cardiac: { name: 'Cardiac', unit: '%', better: 'higher' },
    gastrointestinal: { name: 'Gastrointestinal', unit: '%', better: 'higher' },
    pulmonary: { name: 'Pulmonary', unit: '%', better: 'higher' },
    nuclearMedicine: { name: 'Nuclear medicine', unit: '%', better: 'higher' },
  },
  stats: {
    bestIndividual: { name: 'Best individual accuracy', unit: '%', better: 'higher' },
    mcConfusion: { name: 'Multiple-choice confusion', unit: '%', better: 'lower' },
    cerebralBestIndividualAccuracy: { name: 'Cerebral best individual accuracy', unit: '%', better: 'higher' },
    vascularBestIndividualAccuracy: { name: 'Vascular best individual accuracy', unit: '%', better: 'higher' },
    headAndNeckBestIndividualAccuracy: { name: 'Head and neck best individual accuracy', unit: '%', better: 'higher' },
    spinalBestIndividualAccuracy: { name: 'Spinal best individual accuracy', unit: '%', better: 'higher' },
    musculoskeletalBestIndividualAccuracy: { name: 'Musculoskeletal best individual accuracy', unit: '%', better: 'higher' },
    cardiacBestIndividualAccuracy: { name: 'Cardiac best individual accuracy', unit: '%', better: 'higher' },
    gastrointestinalBestIndividualAccuracy: {
      name: 'Gastrointestinal best individual accuracy',
      unit: '%',
      better: 'higher',
    },
    pulmonaryBestIndividualAccuracy: { name: 'Pulmonary best individual accuracy', unit: '%', better: 'higher' },
    nuclearMedicineBestIndividualAccuracy: { name: 'Nuclear medicine best individual accuracy', unit: '%', better: 'higher' },
    individual: { name: 'Individual accuracy', unit: '%', better: 'higher' },
    confusion: { name: 'Confusion', unit: '%', better: 'lower' },
    promptDeviation: { name: 'Set accuracy standard deviation', unit: '%' },
    invalid: { name: 'Invalid answers', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: '50790d41109a237fa495',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 0,
      score: 17,
      figureDigest: '7709b02877647c8f9831',
      names: {
        '2': 'LLaVA v1.6 Mistral 7B',
        '3': 'BLIP-2 OPT 2.7B',
        '4': 'InstructBLIP Vicuna 7B',
        '5': 'DeepSeek-VL2',
        '6': 'Molmo 7B (version unspecified)',
        '7': 'LLaVA-Med v1.5 Mistral 7B',
        '8': 'RadFM',
        '9': 'Med-Flamingo',
        '10': 'GPT-4o-2024-05-13',
        '11': 'o1-2024-12-17',
        '12': 'Claude 3 Opus',
        '13': 'Gemini 1.5 Pro (snapshot unspecified)',
        '14': 'Gemini 2.0 Flash (snapshot unspecified)',
      },
      setting: 'Best across techniques',
      settings: {
        '10': 'Multiple choice',
        '11': 'Multiple choice',
        '12': 'Multiple choice',
        '13': 'Multiple choice',
        '14': 'Multiple choice',
      },
      metrics: { bestIndividual: 18, mcConfusion: 12 },
      supplements: [
        {
          anchor: 'S3.T2',
          digest: 'feb59c313ae1ef4092f9',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
          model: 0,
          metrics: {
            cerebral: 2,
            vascular: 5,
            headAndNeck: 8,
            spinal: 11,
            musculoskeletal: 14,
            cardiac: 17,
            gastrointestinal: 20,
            pulmonary: 23,
            nuclearMedicine: 26,
            cerebralBestIndividualAccuracy: 3,
            vascularBestIndividualAccuracy: 6,
            headAndNeckBestIndividualAccuracy: 9,
            spinalBestIndividualAccuracy: 12,
            musculoskeletalBestIndividualAccuracy: 15,
            cardiacBestIndividualAccuracy: 18,
            gastrointestinalBestIndividualAccuracy: 21,
            pulmonaryBestIndividualAccuracy: 24,
            nuclearMedicineBestIndividualAccuracy: 27,
          },
          labels: { 'BLIP-2': 'BLIP2' },
          figureDigest: '7ecb8d99685d0ae2bb3d',
        },
      ],
    },
    {
      anchor: 'S3.T1',
      digest: '50790d41109a237fa495',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 2,
      figureDigest: '7709b02877647c8f9831',
      names: {
        '2': 'LLaVA v1.6 Mistral 7B',
        '3': 'BLIP-2 OPT 2.7B',
        '4': 'InstructBLIP Vicuna 7B',
        '5': 'DeepSeek-VL2',
        '6': 'Molmo 7B (version unspecified)',
        '7': 'LLaVA-Med v1.5 Mistral 7B',
        '8': 'RadFM',
        '9': 'Med-Flamingo',
      },
      setting: 'Multiple choice',
      metrics: { individual: 7, confusion: 12 },
    },
    {
      anchor: 'S3.T1',
      digest: '50790d41109a237fa495',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 3,
      figureDigest: '7709b02877647c8f9831',
      names: {
        '2': 'LLaVA v1.6 Mistral 7B',
        '3': 'BLIP-2 OPT 2.7B',
        '4': 'InstructBLIP Vicuna 7B',
        '5': 'DeepSeek-VL2',
        '6': 'Molmo 7B (version unspecified)',
        '7': 'LLaVA-Med v1.5 Mistral 7B',
        '8': 'RadFM',
        '9': 'Med-Flamingo',
      },
      setting: 'Greedy decoding',
      metrics: { individual: 8, confusion: 13 },
    },
    {
      anchor: 'S3.T1',
      digest: '50790d41109a237fa495',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 4,
      figureDigest: '7709b02877647c8f9831',
      names: {
        '2': 'LLaVA v1.6 Mistral 7B',
        '3': 'BLIP-2 OPT 2.7B',
        '4': 'InstructBLIP Vicuna 7B',
        '5': 'DeepSeek-VL2',
        '6': 'Molmo 7B (version unspecified)',
        '7': 'LLaVA-Med v1.5 Mistral 7B',
        '8': 'RadFM',
        '9': 'Med-Flamingo',
      },
      setting: 'Free form',
      metrics: { individual: 9, confusion: 14 },
    },
    {
      anchor: 'S3.T1',
      digest: '50790d41109a237fa495',
      rows: [2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 5,
      figureDigest: '7709b02877647c8f9831',
      names: {
        '2': 'LLaVA v1.6 Mistral 7B',
        '3': 'BLIP-2 OPT 2.7B',
        '4': 'InstructBLIP Vicuna 7B',
        '5': 'DeepSeek-VL2',
        '6': 'Molmo 7B (version unspecified)',
        '7': 'LLaVA-Med v1.5 Mistral 7B',
        '8': 'RadFM',
        '9': 'Med-Flamingo',
      },
      setting: 'Prefix scoring',
      metrics: { individual: 10, confusion: 15 },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 1,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 0',
      trialCount: 10,
      metrics: { promptDeviation: [1, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 2,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 1',
      trialCount: 10,
      metrics: { promptDeviation: [2, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 3,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 2',
      trialCount: 10,
      metrics: { promptDeviation: [3, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 4,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 3',
      trialCount: 10,
      metrics: { promptDeviation: [4, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 5,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 4',
      trialCount: 10,
      metrics: { promptDeviation: [5, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 6,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 5',
      trialCount: 10,
      metrics: { promptDeviation: [6, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 7,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 6',
      trialCount: 10,
      metrics: { promptDeviation: [7, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 8,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 7',
      trialCount: 10,
      metrics: { promptDeviation: [8, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 9,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 8',
      trialCount: 10,
      metrics: { promptDeviation: [9, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 10,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 9',
      trialCount: 10,
      metrics: { promptDeviation: [10, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 11,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, prompt 10',
      trialCount: 10,
      metrics: { promptDeviation: [11, 1, 'std'] },
    },
    {
      anchor: 'A2.T4',
      digest: '916338ad0bf226893cb8',
      rows: [1, 2, 3],
      model: 0,
      score: 12,
      figureDigest: 'bbeec5a78cd2dab8c48c',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'InstructBLIP Vicuna 7B', '3': 'LLaVA-Med v1.5 Mistral 7B' },
      setting: 'Multiple choice, all prompts',
      metrics: { promptDeviation: [12, 1, 'std'] },
    },
    {
      anchor: 'A8.T7',
      digest: '02eafb522359502e2642',
      rows: [3],
      model: 0,
      score: 2,
      figureDigest: 'd7c13d42b3cc62339bc7',
      names: { '3': 'LLaVA-Med v1.5 Mistral 7B + DINOv2' },
      setting: 'Multiple choice',
      metrics: { individual: 6, confusion: 10 },
    },
    {
      anchor: 'A8.T7',
      digest: '02eafb522359502e2642',
      rows: [3],
      model: 0,
      score: 3,
      figureDigest: 'd7c13d42b3cc62339bc7',
      names: { '3': 'LLaVA-Med v1.5 Mistral 7B + DINOv2' },
      setting: 'Greedy decoding',
      metrics: { individual: 7, confusion: 11 },
    },
    {
      anchor: 'A8.T7',
      digest: '02eafb522359502e2642',
      rows: [3],
      model: 0,
      score: 4,
      figureDigest: 'd7c13d42b3cc62339bc7',
      names: { '3': 'LLaVA-Med v1.5 Mistral 7B + DINOv2' },
      setting: 'Prefix scoring',
      metrics: { individual: 8, confusion: 12 },
    },
    {
      anchor: 'A8.T9',
      digest: '19a28f106644d15c005f',
      rows: [1, 2, 3],
      model: 0,
      score: 1,
      figureDigest: 'a6e214809de10330a73e',
      names: { '1': 'GPT-4o-2024-05-13', '2': 'GPT-4o-2024-05-13', '3': 'GPT-4o-2024-05-13' },
      settings: { '1': 'GPT-4o judge, N = 10', '2': 'GPT-4o judge, N = 20', '3': 'GPT-4o judge, N = 50' },
      metrics: { individual: 3, confusion: 5, invalid: 7 },
    },
    {
      anchor: 'A8.T10',
      digest: 'b3d62d1de66080957f5c',
      rows: [2, 3],
      model: 0,
      score: 1,
      figureDigest: '00bfae75710e874355b9',
      names: { '2': 'GPT-4o-2024-05-13', '3': 'GPT-4o-2024-05-13' },
      settings: { '2': 'Majority voting, N = 10', '3': 'Majority voting, N = 100' },
      metrics: { individual: 3, confusion: 5 },
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'A2.p1.1': '2e37e793f0f0909516e5', 'A2.T3': '97076c547cfff596efd9' };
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
board.sources = {
  project: {
    name: 'MediConfusion project leaderboard',
    url: 'https://github.com/MShahabSepehri/MediConfusion',
    feed: 'https://raw.githubusercontent.com/MShahabSepehri/MediConfusion/HEAD/README.md',
    terms: 'The project README reports set accuracy and confusion for additional models.',
  },
};
const projectFeed = board.sources.project.feed;
const paper = board.fetch;
board.fetch = async () => {
  const rows = await paper();
  const text = await fetchText(projectFeed);
  if (createHash('sha256').update(text).digest('hex') !== '6079cf533535c2b3bdaec1e127c69be6b8def6b91c156331521d357a5774cca3')
    throw new Error('Project leaderboard changed');
  const lines = text.split(/\r?\n/);
  const extra: LeaderboardRow[] = [];
  for (const [line, label, version, model] of [
    [56, 'Llama 3.2', '90B-Vision-Instruct', 'Llama-3.2-90B-Vision-Instruct'],
    [62, 'Molmo', '72B-0924', 'Molmo-72B-0924'],
    [64, 'Janus', 'Pro 7B', 'Janus-Pro-7B'],
  ] as const) {
    const cells = lines[line - 1]
      .split('|')
      .slice(1, -1)
      .map((s) => s.trim());
    if (
      cells.length !== 5 ||
      !cells[1].startsWith('[' + label + '](') ||
      cells[2] !== version ||
      !cells.slice(3).every((v) => /^\d+\.\d+$/.test(v))
    )
      throw new Error('Unrecognized project row');
    extra.push({
      model,
      setting: 'Project leaderboard',
      source: 'project',
      score: Number(cells[3]),
      metrics: { confusion: Number(cells[4]) },
    });
  }
  return rows.concat(extra);
};
export default board;
