// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    score: 72.52,
    metrics: {
      riskAssessmentAccuracy: 71.32,
      trafficRuleAdherence: 80.72,
      sceneAwarenessAndObjectUnderstanding: 72.96,
      relevance: 76.65,
      missingDetails: 71.43,
      finalAnswerAccuracy: 57.84,
    },
  },
  {
    model: 'Qwen2.5-VL-7B',
    score: 51.77,
    metrics: {
      riskAssessmentAccuracy: 46.44,
      trafficRuleAdherence: 60.45,
      sceneAwarenessAndObjectUnderstanding: 51.02,
      relevance: 50.15,
      missingDetails: 52.19,
      finalAnswerAccuracy: 37.81,
    },
  },
  {
    model: 'Ovis1.5-Gemma2-9B',
    score: 55.62,
    metrics: {
      riskAssessmentAccuracy: 51.34,
      trafficRuleAdherence: 66.36,
      sceneAwarenessAndObjectUnderstanding: 54.74,
      relevance: 55.72,
      missingDetails: 55.74,
      finalAnswerAccuracy: 48.85,
    },
  },
  {
    model: 'Mulberry-7B',
    score: 57.65,
    metrics: {
      riskAssessmentAccuracy: 51.89,
      trafficRuleAdherence: 63.66,
      sceneAwarenessAndObjectUnderstanding: 56.68,
      relevance: 57.27,
      missingDetails: 57.45,
      finalAnswerAccuracy: 52.86,
    },
  },
  {
    model: 'LLaVA-CoT',
    score: 61.41,
    metrics: {
      riskAssessmentAccuracy: 57.62,
      trafficRuleAdherence: 69.01,
      sceneAwarenessAndObjectUnderstanding: 60.84,
      relevance: 62.72,
      missingDetails: 60.67,
      finalAnswerAccuracy: 49.27,
    },
  },
  {
    model: 'LlamaV-o1',
    score: 63.13,
    metrics: {
      riskAssessmentAccuracy: 60.2,
      trafficRuleAdherence: 73.52,
      sceneAwarenessAndObjectUnderstanding: 62.67,
      relevance: 64.66,
      missingDetails: 63.41,
      finalAnswerAccuracy: 50.02,
    },
  },
  {
    model: 'InternVL2.5-8B',
    score: 71.62,
    metrics: {
      riskAssessmentAccuracy: 69.02,
      trafficRuleAdherence: 78.43,
      sceneAwarenessAndObjectUnderstanding: 71.52,
      relevance: 75.8,
      missingDetails: 70.54,
      finalAnswerAccuracy: 54.87,
    },
  },
  {
    model: 'DriveLMM-o1',
    score: 75.24,
    metrics: {
      riskAssessmentAccuracy: 73.01,
      trafficRuleAdherence: 81.56,
      sceneAwarenessAndObjectUnderstanding: 75.39,
      relevance: 79.42,
      missingDetails: 74.49,
      finalAnswerAccuracy: 62.36,
    },
  },
];
const board: Leaderboard = {
  headline:
    'The authors average the reasoning metrics into one score and report five driving-specific components. Final answer accuracy covers only multiple-choice questions.',
  parts: {
    riskAssessmentAccuracy: { name: 'Risk assessment accuracy', unit: 'score', better: 'higher' },
    trafficRuleAdherence: { name: 'Traffic rule adherence', unit: 'score', better: 'higher' },
    sceneAwarenessAndObjectUnderstanding: {
      name: 'Scene awareness and object understanding',
      unit: 'score',
      better: 'higher',
    },
    relevance: { name: 'Relevance', unit: 'score', better: 'higher' },
    missingDetails: { name: 'Missing details', unit: 'score', better: 'higher' },
  },
  stats: { finalAnswerAccuracy: { name: 'Final answer accuracy', unit: '%', better: 'higher' } },
  benchmark: 'drivelmm-o1',
  terms: 'Results from Table III on page 5 of arXiv:2503.10621. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2503.10621',
  feed: 'https://arxiv.org/pdf/2503.10621',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '236ff570c56861d123d2b9f275db2d9098fd8a42d8f55a502709d1c70eecc83f', rows);
  },
};
export default board;
