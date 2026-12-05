// SalArt-VQA (arXiv:2606.12671, NeurIPS 2026 Oral): diagnosing whether VLMs localize and describe salient
// artifacts in AI-generated images. Reads the live leaderboard.json published on the official GitHub Pages site.
// Headline score is Overall All Q1-4 complete accuracy (%) across all 831 Artifact + Ref-Real images, with all
// nine split and question-level scores in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://zhangruotian.github.io/SalArt-VQA/';
const FEED = 'https://zhangruotian.github.io/SalArt-VQA/leaderboard.json';

interface SalArtModel {
  id: string;
  name: string;
  category?: string;
  scores: {
    artifact_q1: number;
    artifact_all4: number;
    artifact_all3: number;
    real_q1: number;
    real_all4: number;
    real_all3: number;
    generated_all3: number;
    overall_q1: number;
    overall_all4: number;
    overall_all3: number;
  };
}

const board: Leaderboard = {
  benchmark: 'salart-vqa',
  url: PAGE,
  feed: FEED,
  terms: 'The SalArt-VQA project page publishes leaderboard.json publicly on GitHub Pages with no terms restricting automated reading.',
  aliases: {
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Gemini 3.1 Flash Lite': 'gemini-3-1-flash-lite',
    'Claude 4.6 Opus': 'claude-opus-4-6',
    'GPT-5.4': 'gpt-5-4',
    'Claude 4.5 Haiku': 'claude-haiku-4-5',
    'GPT-5.4-nano': 'gpt-5-4-nano',
    'Gemma-4-31B-it': 'gemma-4-31b-it',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
    'Kimi K2.5': 'kimi-k2-5',
    'GLM-4.6V': 'glm-4-6v',
    'GPT-6 Luna': 'gpt-6-luna',
    'GPT-6 Sol': 'gpt-6-sol',
    'GPT-6 Astra': 'gpt-6-astra',
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
    'Gemini 3.7 Flash': 'gemini-3-7-flash',
    'Gemini 3.5 Flash Lite': 'gemini-3-5-flash-lite',
  },
  parts: {
    artifactQ1: { name: 'Artifact Q1 detection recall', group: 'Artifact', unit: '%', better: 'higher' },
    artifactAll4: { name: 'Artifact All Q1-4 complete', group: 'Artifact', unit: '%', better: 'higher' },
    artifactAll3: { name: 'Artifact All Q2-4 grounding', group: 'Artifact', unit: '%', better: 'higher' },
    realQ1: { name: 'Ref-Real Q1 specificity', group: 'Reference', unit: '%', better: 'higher' },
    realAll4: { name: 'Ref-Real All Q1-4 complete', group: 'Reference', unit: '%', better: 'higher' },
    realAll3: { name: 'Ref-Real All Q2-4 grounding', group: 'Reference', unit: '%', better: 'higher' },
    generatedAll3: { name: 'Ref-PG All Q2-4 grounding', group: 'Reference', unit: '%', better: 'higher' },
    overallQ1: { name: 'Overall Q1 detection accuracy', group: 'Overall', unit: '%', better: 'higher' },
    overallAll3: { name: 'Overall All Q2-4 grounding', group: 'Overall', unit: '%', better: 'higher' },
  },
  chart: {
    title: 'Artifact complete understanding against real-reference accuracy',
    x: { key: 'realAll4', label: 'Ref-Real All Q1-4 accuracy', unit: '%', better: 'higher' },
    y: { key: 'artifactAll4', label: 'Artifact All Q1-4 accuracy', unit: '%', better: 'higher' },
    note: 'Highlights the recall-versus-specificity tradeoff between catching real artifacts and avoiding false alarms on clean real images.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ models: SalArtModel[] }>(FEED);
    if (!Array.isArray(data.models) || data.models.length < 5) {
      throw new Error(`SalArt-VQA unexpected leaderboard.json payload (${data.models?.length ?? 0} models)`);
    }
    return data.models.map((m) => ({
      model: m.name,
      score: m.scores.overall_all4,
      ...(m.category === 'Open-weight' ? { open: true } : m.category === 'Closed-source' ? { open: false } : {}),
      metrics: {
        artifactQ1: m.scores.artifact_q1,
        artifactAll4: m.scores.artifact_all4,
        artifactAll3: m.scores.artifact_all3,
        realQ1: m.scores.real_q1,
        realAll4: m.scores.real_all4,
        realAll3: m.scores.real_all3,
        generatedAll3: m.scores.generated_all3,
        overallQ1: m.scores.overall_q1,
        overallAll3: m.scores.overall_all3,
      },
    }));
  },
};

export default board;
