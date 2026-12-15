// The MTEB audio tasks below evaluate one train split by cross-validation.
// The sole split is a deliberate part of each task definition.
import { MTEB_MODEL_STATS } from '../../leaderboards/aila-statute-retrieval.ts';
import { fetchJson } from '../util.ts';
import { checked } from './arxiv-span-tables.ts';

interface AudioResults {
  task: { name: string; mainScore: string; type: string; reference: string; sourceDataset: string };
  splits: string[];
  subsets: string[];
  rows: {
    model: {
      name: string;
      url?: string | null;
      license?: string | null;
      openWeights?: boolean | null;
      totalParamsB?: number | null;
      opennessScore?: number | null;
    } & Partial<Record<keyof typeof MTEB_MODEL_STATS, number | null>>;
    score: number | null;
    rank?: number | null;
    subsetScores: { default?: { train?: number | null } };
    trainedOn?: boolean | null;
  }[];
}

export const audioStats = {
  ...MTEB_MODEL_STATS,
  mtebRank: { name: 'MTEB rank', unit: 'count', better: 'lower', note: 'Position on the MTEB task board at retrieval.' },
  openness: { name: 'MTEB openness score', unit: 'score', better: 'higher' },
  trainedOn: { name: 'Training overlap', unit: 'count', note: 'MTEB marks training on this task as 1 and no training as 0. Unknown overlap has no value.' },
} as const;

const tasks = {
  GTZANGenre: {
    reference: 'https://ieeexplore.ieee.org/abstract/document/1021072', dataset: 'mteb/gtzan-genre', minimum: 74,
  },
  IEMOCAPEmotion: {
    reference: 'https://doi.org/10.1007/s10579-008-9076-6', dataset: 'mteb/iemocap', minimum: 52,
  },
};

export async function audioScores(feed: string, name: keyof typeof tasks) {
  const { task, splits, subsets, rows } = await fetchJson<AudioResults>(feed);
  const expected = tasks[name];
  if (task.name !== name || task.mainScore !== 'accuracy' || task.type !== 'AudioClassification' ||
      task.reference !== expected.reference || task.sourceDataset !== expected.dataset ||
      subsets.length !== 1 || subsets[0] !== 'default' || splits.length !== 1 || splits[0] !== 'train') {
    throw new Error(name + ' task or metric changed');
  }
  return checked(rows.flatMap(({ model, score, rank, subsetScores, trainedOn }) => {
    if (score === null) return [];
    if (!Number.isFinite(score) || score < 0 || score > 1 || subsetScores.default?.train !== score) {
      throw new Error(name + ' accuracy mismatch for ' + model.name);
    }
    const metrics: Record<string, number> = {};
    for (const key of Object.keys(MTEB_MODEL_STATS) as (keyof typeof MTEB_MODEL_STATS)[]) {
      const value = model[key];
      if (value != null && Number.isFinite(value) && value > 0) metrics[key] = value;
    }
    if (rank != null && Number.isInteger(rank) && rank > 0) metrics.mtebRank = rank;
    if (model.opennessScore != null && model.opennessScore >= 0) metrics.openness = model.opennessScore;
    if (typeof trainedOn === 'boolean') metrics.trainedOn = Number(trainedOn);
    // Shift the source decimal without introducing floating-point multiplication artifacts.
    const [digits, exponent = '0'] = String(score).split('e');
    return [{
      model: model.name, setting: 'MTEB, five-fold audio classification', score: Number(digits + 'e' + (Number(exponent) + 2)),
      params: model.totalParamsB && model.totalParamsB > 0 ? model.totalParamsB : undefined,
      open: model.openWeights ?? undefined, license: model.license || undefined, link: model.url || undefined, metrics,
    }];
  }), expected.minimum);
}
