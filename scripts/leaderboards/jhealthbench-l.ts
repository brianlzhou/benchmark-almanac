import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'jhealthbench-l',
  paper: '2611.34024',
  terms: 'Results from Tables 6 and 9 of arXiv:2611.34024. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 6 reports the localized rubric score across all 79 consultations. Scores are percentages. Run dates and reasoning settings come from Table 9.',
  parts: {
    accuracy: { name: 'Accuracy' },
    completeness: { name: 'Completeness' },
    context: { name: 'Context awareness' },
    communication: { name: 'Communication' },
    instruction: { name: 'Instruction following' },
    japan: { name: 'Japan-specific criteria' },
  },
  stats: {
    translation: { name: 'Translation-only rubric score', unit: '%', better: 'higher' },
    delta: { name: 'Change after localization (percentage points)', unit: 'score' },
    accuracyChange: {
      name: 'Accuracy change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    completenessChange: {
      name: 'Completeness change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    contextChange: {
      name: 'Context awareness change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    communicationChange: {
      name: 'Communication change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    instructionChange: {
      name: 'Instruction following change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    japanChange: {
      name: 'Japan-specific criteria change (percentage points)',
      unit: 'score',
      note: 'Table 6 gives the localized score minus the translation-only score in parentheses.',
    },
    temperature: { name: 'Sampling temperature', unit: 'score' },
    topP: { name: 'Sampling top-p', unit: 'score' },
    topK: { name: 'Sampling top-k', unit: 'count', note: 'Table 9 uses a dash for unrestricted top-k.' },
  },
  blocks: [
    {
      anchor: 'S5.T6',
      digest: 'd4e269e45a31f76911d8',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
      model: 1,
      score: [3, 100],
      figureDigest: '31fb958735ab29f9be3b',
      names: { '19': 'Weblab-MedLLM-gpt-oss-120b (GGUF)' },
      settings: {
        '2': 'medium',
        '3': 'medium',
        '4': 'medium',
        '5': 'medium',
        '6': 'medium',
        '7': 'medium',
        '8': 'medium',
        '16': 'medium',
        '18': 'medium',
        '19': 'medium',
        '10': 'thinking',
        '11': 'thinking',
        '12': 'thinking',
        '13': 'thinking',
        '14': 'thinking',
        '15': 'thinking',
        '9': 'non-thinking',
      },
      dates: {
        '2': '2026-10-14',
        '3': '2026-10-14',
        '4': '2026-10-14',
        '5': '2026-10-14',
        '6': '2026-10-14',
        '7': '2026-10-14',
        '8': '2026-10-14',
        '9': '2026-10-14',
        '18': '2026-10-14',
        '11': '2026-10-19',
        '12': '2026-10-19',
        '13': '2026-10-19',
        '14': '2026-10-19',
        '15': '2026-10-19',
        '16': '2026-10-19',
        '17': '2026-10-19',
        '10': '2026-11-03',
        '19': '2026-10-20',
      },
      metrics: {
        accuracy: [5, 100],
        completeness: [6, 100],
        context: [7, 100],
        communication: [8, 100],
        instruction: [9, 100],
        japan: [10, 100],
        translation: [2, 100],
        delta: [4, 100],
        accuracyChange: [5, 100, 'parentheses'],
        completenessChange: [6, 100, 'parentheses'],
        contextChange: [7, 100, 'parentheses'],
        communicationChange: [8, 100, 'parentheses'],
        instructionChange: [9, 100, 'parentheses'],
        japanChange: [10, 100, 'parentheses'],
      },
    },
  ],
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const main = reviewed('S5.T6', 'd4e269e45a31f76911d8', '31fb958735ab29f9be3b');
    const settings = reviewed('A3.T9', '95994881ecdd7dd1eaf7', '26c576ad1f0a2a7cac94');

    // Table 9 lists generation and grading dates separately and orders several models differently.
    // Only generation dates identify these runs. Parentheses in the table distinguish SFT and RL.
    const labels: Record<string, string> = {
      'Qwen3-Swallow-32B-RL': 'Qwen3-Swallow-32B (RL)',
      'Qwen3-Swallow-32B-SFT': 'Qwen3-Swallow-32B (SFT)',
      'Qwen3-Swallow-8B-RL': 'Qwen3-Swallow-8B (RL)',
      'Qwen3-Swallow-8B-SFT': 'Qwen3-Swallow-8B (SFT)',
      'LLM-jp-4 8B-thinking': 'LLM-jp-4 8B (thinking)',
      'LLM-jp-4 8B-instruct': 'LLM-jp-4 8B (instruct)',
    };
    for (const [i, r] of result.entries()) {
      const key = main[config.blocks[0].rows[i]][1];
      const matches = settings.slice(1, 19).filter((s) => s[0] === (labels[key] ?? key));
      if (matches.length !== 1 || matches[0][5].split(' / ')[0] !== r.date || !r.metrics)
        throw new Error('Table 9 run mismatch ' + key);
      const sampling = matches[0][3];
      if (sampling === 'provider default') continue;
      const triple = sampling.match(/^(\d+(?:\.\d+)?) \/ (\d+(?:\.\d+)?) \/ (-|\d+)$/);
      if (!triple) throw new Error('Unclear sampling parameters for ' + key);
      r.metrics.temperature = +triple[1];
      r.metrics.topP = +triple[2];
      if (triple[3] !== '-') r.metrics.topK = +triple[3];
    }

    return result;
  },
};
export default board;
