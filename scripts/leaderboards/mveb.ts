// The live MVEB v1 board defaults to Elo. Its paper uses Borda. The API also
// returns ratings for partial entries that the website hides from the Elo table.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { MTEB_MODEL_STATS } from './aila-statute-retrieval.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://mteb-leaderboard-backend.hf.space/v1/benchmarks/MVEB%28v1%29/scores';
const groups: Record<string, [string, string, string[]]> = {
  Any2AnyRetrieval: ['Retrieval', 'ndcg_at_10', [
    'AVMemeExamAT2VRetrieval', 'ActivityNetCaptionsT2VRetrieval', 'AudioCapsAVVA2TRetrieval',
    'AudioCapsAVVT2ARetrieval', 'MSVDT2VRetrieval', 'VALOR32KT2VARetrieval', 'VATEXV2ARetrieval',
    'VATEXVA2TRetrieval', 'VGGSoundAVA2VRetrieval', 'YouCook2T2VARetrieval',
  ]],
  VideoCentricQA: ['Video question answering', 'accuracy', ['EgoSchemaVideoCentricQA']],
  VideoClassification: ['Video classification', 'accuracy', [
    'AVEDatasetClassification', 'AVMemeAudioVideoClassification', 'BreakfastClassification',
    'Kinetics700VA', 'RAVDESSAVClassification', 'UCF101VideoAudioClassification',
  ]],
  VideoClustering: ['Video clustering', 'v_measure', ['MELDEmotionAudioVideoClustering', 'MusicAVQACLSAudioVideoClustering']],
  VideoPairClassification: ['Video pair classification', 'max_ap', ['HumanAnimalCartoonVAPairClassification', 'MusicAVQAVAPairClassification']],
  VideoZeroshotClassification: ['Zero-shot video classification', 'accuracy', ['HMDB51ZeroShot', 'WorldSenseAudioVideoZeroShot']],
};
const types = Object.keys(groups);
const tasks = Object.values(groups).flatMap(([, , names]) => names);
const parts: Record<string, BoardPart> = {};
for (const [type, [name, , names]] of Object.entries(groups)) {
  parts[type] = { name, group: 'Task type', unit: 'score', better: 'higher' };
  for (const task of names) parts[task] = { name: task, group: name, unit: 'score', better: 'higher' };
}

// Preserve the original complete submissions even if other models enter the table.
const retained = [
  'LCO-Embedding/LCO-Embedding-Omni-7B', 'LCO-Embedding/LCO-Embedding-Omni-3B',
  'Haon-Chen/e5-omni-7B', 'Haon-Chen/e5-omni-3B', 'BidirLM/BidirLM-Omni-2.5B-Embedding',
  'encord-team/ebind-audio-vision', 'encord-team/ebind-full', 'Tevatron/OmniEmbed-v0.1',
  'facebook/pe-av-large', 'facebook/pe-av-base', 'facebook/pe-av-small', 'nvidia/omni-embed-nemotron-3b',
  'jinaai/jina-embeddings-v5.1-omni-small', 'jinaai/jina-embeddings-v5.1-omni-nano',
  'jinaai/jina-embeddings-v5-omni-small', 'jinaai/jina-embeddings-v5-omni-nano',
  'Qwen/Qwen2.5-Omni-7B', 'Qwen/Qwen2.5-Omni-3B',
];

interface Entry {
  rank: number;
  model: {
    name: string; url: string; license: string; openWeights: boolean; releaseDate: string;
    memoryUsageMb: number; opennessScore: number; instructionTuned: boolean;
    activeParamsB: number; totalParamsB: number; embeddingDim: number; maxTokens: number; zeroShotPct: number;
  };
  activeParamsB: number; totalParamsB: number; embeddingDim: number; maxTokens: number; zeroShotPct: number;
  meanTask: number | null; meanTaskType: number | null; btScore: number; btScoreLow: number; btScoreHigh: number;
  meanPublic: number | null; meanPrivate: number | null; trainedOnTasks: string[];
  scoresByTask: Record<string, number>; scoresByTaskType: Record<string, number>;
  scoresByCustomGroup: Record<string, unknown>;
}
interface Results {
  benchmarkName: string; taskTypes: string[]; tasks: string[]; rows: Entry[];
  tasksMeta: { name: string; type: string; mainScore: string }[];
  customGroupings: unknown[]; aggregations: string[];
}

function sameKeys(actual: string[], expected: string[]) {
  return actual.length === expected.length && expected.every(k => actual.includes(k));
}

function checkMean(mean: number, values: number[], name: string) {
  if (!Number.isFinite(mean) || Math.abs(mean - values.reduce((a, b) => a + b, 0) / values.length) > 1e-9) {
    throw new Error('Inconsistent MVEB mean for ' + name);
  }
}

function read(data: Results): LeaderboardRow[] {
  if (data.benchmarkName !== 'MVEB(v1)' || !sameKeys(data.tasks, tasks) || !sameKeys(data.taskTypes, types) ||
      !sameKeys(data.aggregations, ['mean_task', 'mean_task_type', 'task_types']) || data.customGroupings.length ||
      !sameKeys(data.tasksMeta.map(t => t.name), tasks) ||
      data.tasksMeta.some(t => !groups[t.type]?.[2].includes(t.name) || groups[t.type][1] !== t.mainScore)) {
    throw new Error('Review changed MVEB tasks or scoring');
  }
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const r of data.rows) {
    const m = r.model;
    if (!m.name || m.name.trim() !== m.name || seen.has(m.name) ||
        !Number.isSafeInteger(r.rank) || r.rank < 1 || r.rank > data.rows.length) throw new Error('Invalid MVEB identity or rank');
    seen.add(m.name);
    const scores = r.scoresByTask;
    const typesPresent = types.filter(k => groups[k][2].every(task => Object.hasOwn(scores, task)));
    if (Object.keys(scores).some(t => !tasks.includes(t)) || !sameKeys(Object.keys(r.scoresByTaskType), typesPresent) ||
        Object.keys(r.scoresByCustomGroup).length || r.meanPublic !== null || r.meanPrivate !== null ||
        Object.values(scores).some(x => !Number.isFinite(x) || x < 0 || x > 1)) {
      throw new Error('Invalid MVEB task coverage for ' + m.name);
    }
    for (const k of typesPresent) checkMean(r.scoresByTaskType[k], groups[k][2].map(t => scores[t]), m.name);
    if (Object.keys(scores).length < tasks.length) {
      if (r.meanTask !== null || r.meanTaskType !== null) throw new Error('Partial MVEB submission with a mean');
      continue;
    }
    if (r.meanTask === null || r.meanTaskType === null) throw new Error('Missing complete MVEB means');
    checkMean(r.meanTask, Object.values(scores), m.name);
    checkMean(r.meanTaskType, Object.values(r.scoresByTaskType), m.name);
    if (![r.btScore, r.btScoreLow, r.btScoreHigh].every(Number.isFinite) ||
        !(r.btScoreLow < r.btScoreHigh && r.btScoreLow <= r.btScore && r.btScore <= r.btScoreHigh)) {
      throw new Error('Invalid MVEB Elo or interval for ' + m.name);
    }

    if (m.url !== 'https://huggingface.co/' + m.name || !m.license || typeof m.openWeights !== 'boolean' || typeof m.instructionTuned !== 'boolean' ||
        !/^\d{4}-\d\d-\d\d$/.test(m.releaseDate) || new Date(m.releaseDate).toISOString().slice(0, 10) !== m.releaseDate ||
        ![m.memoryUsageMb, m.activeParamsB, m.totalParamsB, m.maxTokens, m.embeddingDim].every(x => Number.isFinite(x) && x > 0) ||
        !Number.isFinite(m.opennessScore) || m.opennessScore < 0 || m.activeParamsB > m.totalParamsB ||
        !Number.isInteger(r.zeroShotPct) || r.zeroShotPct < -1 || r.zeroShotPct > 100 ||
        (['activeParamsB', 'totalParamsB', 'embeddingDim', 'maxTokens', 'zeroShotPct'] as const).some(k => m[k] !== r[k])) {
      throw new Error('Invalid MVEB model metadata for ' + m.name);
    }
    const metrics: Record<string, number> = {
      ...scores, ...r.scoresByTaskType, apiRank: r.rank,
      // Lab comparisons and the paper give the overall means in points.
      meanTask: r.meanTask * 100, meanTaskType: r.meanTaskType * 100,
      activeParamsB: m.activeParamsB, totalParamsB: m.totalParamsB, memoryUsageMb: m.memoryUsageMb,
      maxTokens: m.maxTokens, embeddingDim: m.embeddingDim, openness: m.opennessScore, instructionTuned: Number(m.instructionTuned),
    };
    // MTEB uses -1 for an undisclosed training overlap. It is not a percentage.
    if (r.zeroShotPct >= 0) metrics.zeroShotPct = r.zeroShotPct;
    rows.push({
      model: m.name, score: r.btScore, low: r.btScoreLow, high: r.btScoreHigh, metrics,
      preserveSourceNumbers: true, link: m.url, params: m.totalParamsB, reportedRelease: m.releaseDate,
      open: m.openWeights, license: m.license,
    });
  }
  if (retained.some(name => !rows.some(r => r.model === name))) throw new Error('Missing complete MVEB submission');
  // The API can place partial entries between complete entries. Compare the order, allowing those gaps.
  rows.sort((a, b) => a.metrics!.apiRank - b.metrics!.apiRank);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (a.score < b.score || (a.metrics!.apiRank === b.metrics!.apiRank) !== (a.score === b.score)) {
      throw new Error('Review changed MVEB Elo ranking');
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'mveb', url: 'https://leaderboard.mteb.org/benchmark/MVEB-v1', feed, host: 'MTEB',
  terms: 'MTEB publishes results under CC0 1.0 at https://huggingface.co/datasets/mteb/results. The public API permits crawling.',
  headline: 'MTEB ranks models by Elo across 23 video tasks. Only complete submissions qualify. Task and group scores range from 0 to 1. Overall means use a 0 to 100 scale.',
  measures: { meanTask: 'mean-task' },
  aliasesOnly: true,
  aliases: {
    'jinaai/jina-embeddings-v5.1-omni-small': 'jina-embeddings-v5-1-omni-small',
    'jinaai/jina-embeddings-v5.1-omni-nano': 'jina-embeddings-v5-1-omni-nano',
    'jinaai/jina-embeddings-v5-omni-small': 'jina-embeddings-v5-omni-small',
    'jinaai/jina-embeddings-v5-omni-nano': 'jina-embeddings-v5-omni-nano',
    'Qwen/Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Qwen/Qwen2.5-Omni-3B': 'qwen2-5-omni-3b',
  },
  parts,
  stats: {
    ...MTEB_MODEL_STATS,
    meanTask: { name: 'Mean across tasks (0 to 100)', unit: 'score', better: 'higher' },
    meanTaskType: { name: 'Mean across task types (0 to 100)', unit: 'score', better: 'higher' },
    apiRank: { name: 'MTEB API rank', unit: 'count', better: 'lower', note: 'The API includes partial submissions in the rank sequence.' },
    totalParamsB: { name: 'Total parameters', unit: 'billions' },
    openness: { name: 'MTEB openness score', unit: 'score', better: 'higher' },
    instructionTuned: { name: 'Instruction tuning', unit: 'count', note: 'MTEB marks instruction tuning with 1 and its absence with 0.' },
    zeroShotPct: { name: 'Zero-shot share', unit: '%', note: 'MTEB reports the share of tasks without training overlap when known.' },
  },
  async fetch() { return read(await fetchJson<Results>(feed)); },
};
export default board;
