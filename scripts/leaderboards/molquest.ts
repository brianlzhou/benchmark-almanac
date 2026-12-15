import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

function mapMolQuestModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const hasDagger = /†/.test(s);
  const hasDoubleDagger = /‡/.test(s);
  const base = s.replace(/[†‡]+$/g, '').trim();

  if (base === 'DeepSeek V3.2') {
    return { model: 'DeepSeek-V3.2', setting: hasDagger ? 'thinking' : 'non-thinking' };
  }
  if (base === 'Qwen3 Max') {
    return { model: 'Qwen3-Max', setting: hasDagger ? 'thinking' : 'non-thinking' };
  }
  if (base === 'Claude Opus 4.5') {
    return { model: 'Claude Opus 4.5', setting: hasDoubleDagger ? 'extended thinking' : undefined };
  }
  if (base === 'GPT-5.5 High') {
    return { model: 'GPT-5.5', setting: 'high' };
  }
  if (base === 'Kimi K2' && hasDagger) {
    return { model: 'Kimi K2 Thinking' };
  }
  if (base === 'Doubao-1.8') return { model: 'Doubao-Seed-1.8' };
  if (base === 'Doubao-2.0 Pro') return { model: 'Doubao-Seed-2.0-Pro' };
  if (base === 'DeepSeek V3.1') return { model: 'DeepSeek-V3.1' };
  if (base === 'Qwen3.5 Plus') {
    return { model: 'Qwen3.5-Plus', setting: hasDagger ? 'thinking' : undefined };
  }
  return { model: guardSnapshot(base), ...(hasDagger ? { setting: 'thinking' } : {}) };
}

const board: Leaderboard = {
  benchmark: 'molquest',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.196/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.196.pdf',
  terms: 'Table 2 from the MolQuest paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Stereochemistry-agnostic molecular structure elucidation accuracy (%) under the interactive Agent setting from Table 2.',
  stats: {
    baseAccuracy: { name: 'Baseline Accuracy', unit: '%', better: 'higher', note: 'Single-turn Baseline accuracy with all spectra provided upfront from Table 2.' },
    agentValidity: { name: 'Agent SMILES Validity', unit: '%', better: 'higher', note: 'Fraction of Agent predictions parseable by RDKit into valid chemical graphs.' },
    baseValidity: { name: 'Baseline SMILES Validity', unit: '%', better: 'higher' },
    agentSimilarity: { name: 'Agent Tanimoto Similarity', unit: '%', better: 'higher', note: 'Average Tanimoto fingerprint similarity (%) under the Agent setting.' },
    agentCalibration: { name: 'Agent Calibration Error (RMSCE)', unit: '%', better: 'lower', note: 'Root mean squared calibration error (%) under the Agent setting.' },
    agentFormulaCons: { name: 'Agent Formula Conservation', unit: '%', better: 'higher', note: 'Formula conservation rate (%) among RDKit-valid Agent predictions.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Accuracy\s+↑\s+Validity\s+↑/, /Table\s+2:\s*Main results on MolQuest/, 6000);
    const out: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9. -]+[†‡]?)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/);
      if (!m) continue;
      const spec = mapMolQuestModel(m[1]);
      const n = m[2].trim().split(/\s+/).map(Number);
      out.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: n[0],
        metrics: {
          baseAccuracy: n[1],
          agentValidity: n[2],
          baseValidity: n[3],
          agentSimilarity: n[4],
          agentCalibration: n[6],
          agentFormulaCons: n[8],
        },
      });
    }
    if (out.length !== 16) throw new Error(`molquest: expected 16 rows, got ${out.length}`);
    return out;
  },
};

export default board;
