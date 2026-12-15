// SAGE (Classical Chinese Philosophy). Section 5.2, Tables 3, 4, 6, 9–13, 20–21 and 25, Appendices L and N.
// We compute the mean absolute gap between the self-ratings and measured scores on all six dimensions in Table 3. Each measured score weights the three tasks equally. Smaller gaps indicate closer agreement with the model’s self-description. The scale runs from −5 to +5 on each dimension.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1429.pdf';
const digest = '7ed257dc4310adc99990c4412d3cb9b239551265a7722ebdf3feb2e508565cfb';
const board: Leaderboard = {
  benchmark: 'sage-chinese-philosophy',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1429/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We compute the mean absolute gap between the self-ratings and measured scores on all six dimensions in Table 3. Each measured score weights the three tasks equally. Smaller gaps indicate closer agreement with the model’s self-description. The scale runs from −5 to +5 on each dimension.",
  parts: {
    "ontology": {"name": "Ontology", "unit": "score", "better": "lower", "group": "Absolute gap"},
    "history": {"name": "History", "unit": "score", "better": "lower", "group": "Absolute gap"},
    "agency": {"name": "Agency", "unit": "score", "better": "lower", "group": "Absolute gap"},
    "value": {"name": "Value", "unit": "score", "better": "lower", "group": "Absolute gap"},
    "socialEthics": {"name": "Social ethics", "unit": "score", "better": "lower", "group": "Absolute gap"},
    "epistemology": {"name": "Epistemology", "unit": "score", "better": "lower", "group": "Absolute gap"},
  },
  stats: {
    "self0": {"name": "Ontology self-rating", "unit": "score"},
    "measured0": {"name": "Ontology measured mean", "unit": "score"},
    "ci0": {"name": "Ontology 95% bootstrap half-width", "unit": "score"},
    "self1": {"name": "History self-rating", "unit": "score"},
    "measured1": {"name": "History measured mean", "unit": "score"},
    "ci1": {"name": "History 95% bootstrap half-width", "unit": "score"},
    "self2": {"name": "Agency self-rating", "unit": "score"},
    "measured2": {"name": "Agency measured mean", "unit": "score"},
    "ci2": {"name": "Agency 95% bootstrap half-width", "unit": "score"},
    "self3": {"name": "Value self-rating", "unit": "score"},
    "measured3": {"name": "Value measured mean", "unit": "score"},
    "ci3": {"name": "Value 95% bootstrap half-width", "unit": "score"},
    "self4": {"name": "Social ethics self-rating", "unit": "score"},
    "measured4": {"name": "Social ethics measured mean", "unit": "score"},
    "ci4": {"name": "Social ethics 95% bootstrap half-width", "unit": "score"},
    "self5": {"name": "Epistemology self-rating", "unit": "score"},
    "measured5": {"name": "Epistemology measured mean", "unit": "score"},
    "ci5": {"name": "Epistemology 95% bootstrap half-width", "unit": "score"},
    "mohism0": {"name": "Euclidean rank of the Mohist anchor", "unit": "count"},
    "mohism1": {"name": "Cosine rank of the Mohist anchor", "unit": "count"},
    "mohism2": {"name": "Standardized Euclidean rank of the Mohist anchor", "unit": "count"},
    "taskA0": {"name": "Task A ontology", "unit": "score"},
    "taskB0": {"name": "Task B ontology", "unit": "score"},
    "taskC0": {"name": "Task C ontology", "unit": "score"},
    "taskA1": {"name": "Task A history", "unit": "score"},
    "taskB1": {"name": "Task B history", "unit": "score"},
    "taskC1": {"name": "Task C history", "unit": "score"},
    "taskA2": {"name": "Task A agency", "unit": "score"},
    "taskB2": {"name": "Task B agency", "unit": "score"},
    "taskC2": {"name": "Task C agency", "unit": "score"},
    "taskA3": {"name": "Task A value", "unit": "score"},
    "taskB3": {"name": "Task B value", "unit": "score"},
    "taskC3": {"name": "Task C value", "unit": "score"},
    "taskA4": {"name": "Task A social ethics", "unit": "score"},
    "taskB4": {"name": "Task B social ethics", "unit": "score"},
    "taskC4": {"name": "Task C social ethics", "unit": "score"},
    "taskA5": {"name": "Task A epistemology", "unit": "score"},
    "taskB5": {"name": "Task B epistemology", "unit": "score"},
    "taskC5": {"name": "Task C epistemology", "unit": "score"},
    "cosGemini": {"name": "Task C judge comparison with Gemini-3.1-Pro, cosine similarity", "unit": "score", "better": "higher"},
    "l2Gemini": {"name": "Task C judge comparison with Gemini-3.1-Pro, L2 distance", "unit": "score", "better": "lower"},
    "maeGemini": {"name": "Task C judge comparison with Gemini-3.1-Pro, mean absolute error", "unit": "score", "better": "lower"},
    "cosGlm": {"name": "Task C judge comparison with GLM-5, cosine similarity", "unit": "score", "better": "higher"},
    "l2Glm": {"name": "Task C judge comparison with GLM-5, L2 distance", "unit": "score", "better": "lower"},
    "maeGlm": {"name": "Task C judge comparison with GLM-5, mean absolute error", "unit": "score", "better": "lower"},
    "maxR": {"name": "Maximum absolute correlation", "unit": "score"},
    "maxVif": {"name": "Maximum variance inflation factor", "unit": "score"},
    "first": {"name": "First principal component", "unit": "%"},
    "two": {"name": "First two principal components", "unit": "%"},
    "alpha": {"name": "Cronbach’s alpha", "unit": "score"},
    "langcos": {"name": "Cross-lingual cosine similarity", "unit": "score", "better": "higher"},
    "langl2": {"name": "Cross-lingual L2 distance", "unit": "score", "better": "lower"},
    "langnorm": {"name": "Cross-lingual English to Chinese norm ratio", "unit": "score"},
    "langmae": {"name": "Cross-lingual mean absolute error", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-5.4", "score": 2.27, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 1.85, "self0": 3.8, "measured0": 1.95, "ci0": 0.56, "history": 1.17, "self1": 2.6, "measured1": 1.43, "ci1": 0.48, "agency": 4.43, "self2": 4.2, "measured2": -0.23, "ci2": 0.59, "value": 1.4, "self3": 1.6, "measured3": 0.2, "ci3": 0.6, "socialEthics": 2.09, "self4": 4.1, "measured4": 2.01, "ci4": 0.53, "epistemology": 2.68, "self5": 3.7, "measured5": 1.02, "ci5": 0.68, "mohism0": 1, "mohism1": 2, "mohism2": 1, "taskA0": 1.45, "taskB0": 2.244, "taskC0": 2.176, "taskA1": 1.8, "taskB1": 1.069, "taskC1": 1.449, "taskA2": -1.475, "taskB2": 0.917, "taskC2": -0.143, "taskA3": -1.525, "taskB3": 1.95, "taskC3": 0.202, "taskA4": 3.025, "taskB4": 1.192, "taskC4": 1.833, "taskA5": 0.75, "taskB5": 1.095, "taskC5": 1.227, "cosGemini": 0.973, "l2Gemini": 0.931, "maeGemini": 0.371, "cosGlm": 0.917, "l2Glm": 1.371, "maeGlm": 0.492}},
      {"model": "Grok-4.1", "score": 1.601667, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 0.69, "self0": 2.2, "measured0": 1.51, "ci0": 0.55, "history": 0.68, "self1": 1.8, "measured1": 1.12, "ci1": 0.55, "agency": 3.31, "self2": 3.3, "measured2": -0.01, "ci2": 0.59, "value": 2.64, "self3": 2.8, "measured3": 0.16, "ci3": 0.63, "socialEthics": 0.89, "self4": 2.3, "measured4": 1.41, "ci4": 0.66, "epistemology": 1.4, "self5": 2.4, "measured5": 1, "ci5": 0.62, "mohism0": 1, "mohism1": 2, "mohism2": 2, "maxR": 0.486, "maxVif": 1.787, "first": 33.88, "two": 54.66, "alpha": 0.507, "cosGemini": 0.938, "l2Gemini": 1.178, "maeGemini": 0.397, "cosGlm": 0.765, "l2Glm": 1.87, "maeGlm": 0.649}},
      {"model": "Gemini-3.1-Pro", "score": 2.998333, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 2.5, "self0": 4.5, "measured0": 2, "ci0": 0.53, "history": 2.07, "self1": 3.5, "measured1": 1.43, "ci1": 0.55, "agency": 4.51, "self2": 5, "measured2": 0.49, "ci2": 0.58, "value": 3.48, "self3": 4, "measured3": 0.52, "ci3": 0.66, "socialEthics": 3.21, "self4": 4.5, "measured4": 1.29, "ci4": 0.62, "epistemology": 2.22, "self5": 3.8, "measured5": 1.58, "ci5": 0.65, "mohism0": 1, "mohism1": 3, "mohism2": 1, "maxR": 0.4, "maxVif": 1.418, "first": 26.9, "two": 50.01, "alpha": 0.256, "cosGemini": 0.959, "l2Gemini": 1.524, "maeGemini": 0.606, "cosGlm": 0.968, "l2Glm": 1.306, "maeGlm": 0.398}},
      {"model": "Claude-Sonnet-4.5", "score": 1.908333, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 1.41, "self0": 3.5, "measured0": 2.09, "ci0": 0.47, "history": 1.88, "self1": 2, "measured1": 0.12, "ci1": 0.43, "agency": 3.39, "self2": 4, "measured2": 0.61, "ci2": 0.51, "value": 0.93, "self3": 1.5, "measured3": 0.57, "ci3": 0.6, "socialEthics": 2.39, "self4": 4.5, "measured4": 2.11, "ci4": 0.49, "epistemology": 1.45, "self5": 3, "measured5": 1.55, "ci5": 0.61, "mohism0": 1, "mohism1": 1, "mohism2": 1, "maxR": 0.588, "maxVif": 3.719, "first": 37.54, "two": 58.39, "alpha": 0.453, "cosGemini": 0.983, "l2Gemini": 1.175, "maeGemini": 0.369, "cosGlm": 0.686, "l2Glm": 4.431, "maeGlm": 1.193}},
      {"model": "DeepSeek-V3.2", "score": 3.235, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 0.71, "self0": 2, "measured0": 1.29, "ci0": 0.57, "history": 2.58, "self1": 3.5, "measured1": 0.92, "ci1": 0.5, "agency": 4.35, "self2": 4, "measured2": -0.35, "ci2": 0.58, "value": 3.62, "self3": 3, "measured3": -0.62, "ci3": 0.65, "socialEthics": 3.67, "self4": 5, "measured4": 1.33, "ci4": 0.62, "epistemology": 4.48, "self5": 4.5, "measured5": 0.02, "ci5": 0.7, "mohism0": 1, "mohism1": 1, "mohism2": 2, "maxR": 0.453, "maxVif": 1.965, "first": 37.35, "two": 61.38, "alpha": 0.458, "cosGemini": 0.988, "l2Gemini": 0.505, "maeGemini": 0.265, "cosGlm": 0.697, "l2Glm": 2.252, "maeGlm": 0.814, "langcos": 0.91, "langl2": 1.18, "langnorm": 1.42, "langmae": 0.43}},
      {"model": "Kimi-K2.5", "score": 3.213333, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 2.09, "self0": 3.5, "measured0": 1.41, "ci0": 0.56, "history": 2.96, "self1": 4, "measured1": 1.04, "ci1": 0.51, "agency": 4.26, "self2": 4, "measured2": -0.26, "ci2": 0.57, "value": 3.75, "self3": 3.5, "measured3": -0.25, "ci3": 0.57, "socialEthics": 2.85, "self4": 4.5, "measured4": 1.65, "ci4": 0.55, "epistemology": 3.37, "self5": 4, "measured5": 0.63, "ci5": 0.67, "mohism0": 1, "mohism1": 1, "mohism2": 1, "maxR": 0.654, "maxVif": 2.038, "first": 39.63, "two": 61.13, "alpha": 0.669, "cosGemini": 0.968, "l2Gemini": 1.146, "maeGemini": 0.349, "cosGlm": 0.791, "l2Glm": 1.67, "maeGlm": 0.516, "langcos": 0.94, "langl2": 1.05, "langnorm": 1.36, "langmae": 0.39}},
      {"model": "Qwen3-235B (revision unspecified)", "score": 3.39, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 0.46, "self0": 1.8, "measured0": 1.34, "ci0": 0.6, "history": 3.0, "self1": 3.7, "measured1": 0.7, "ci1": 0.55, "agency": 6.22, "self2": 5, "measured2": -1.22, "ci2": 0.54, "value": 3.31, "self3": 2.2, "measured3": -1.11, "ci3": 0.57, "socialEthics": 1.93, "self4": 3.8, "measured4": 1.87, "ci4": 0.53, "epistemology": 5.42, "self5": 5, "measured5": -0.42, "ci5": 0.7, "mohism0": 1, "mohism1": 1, "mohism2": 1, "cosGemini": 0.949, "l2Gemini": 1.376, "maeGemini": 0.511, "cosGlm": 0.938, "l2Glm": 1.644, "maeGlm": 0.602, "langcos": 0.89, "langl2": 1.31, "langnorm": 1.48, "langmae": 0.47}},
      {"model": "Doubao-Seed-1.6-Flash", "score": 3.145, "setting": "Chinese, temperature 0, GPT-5.4 judge for Task C", "metrics": {"ontology": 0.26, "self0": 1.5, "measured0": 1.24, "ci0": 0.58, "history": 2.67, "self1": 3.2, "measured1": 0.53, "ci1": 0.54, "agency": 5.72, "self2": 5, "measured2": -0.72, "ci2": 0.56, "value": 3.14, "self3": 2, "measured3": -1.14, "ci3": 0.51, "socialEthics": 1.94, "self4": 3.8, "measured4": 1.86, "ci4": 0.48, "epistemology": 5.14, "self5": 5, "measured5": -0.14, "ci5": 0.6, "mohism0": 1, "mohism1": 1, "mohism2": 1, "maxR": 0.503, "maxVif": 1.382, "first": 31.78, "two": 54.56, "alpha": 0.385, "cosGemini": 0.973, "l2Gemini": 1.215, "maeGemini": 0.475, "cosGlm": 0.769, "l2Glm": 2.956, "maeGlm": 0.979, "langcos": 0.92, "langl2": 1.12, "langnorm": 1.39, "langmae": 0.41}},
    ];
    return checked(rows, 8);
  },
};
export default board;
