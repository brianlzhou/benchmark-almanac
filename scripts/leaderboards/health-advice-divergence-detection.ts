import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1828.pdf';

const board: Leaderboard = {
  benchmark: 'health-advice-divergence-detection',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1828/',
  feed: FEED,
  terms: 'Table 2 from the Health Advice Divergence Detection Findings of EMNLP 2026 paper (2026.findings-emnlp.1828, ACL Anthology, CC BY 4.0).',
  headline: 'Binary divergence detection F1 (%) on the full 2,110-sample test set from Table 2, with multi-class Macro F1 and binary precision and recall in stats (500-sample subset Table 1 excluded).',
  harnesses: 'system',
  stats: {
    multiClassMacroF1: { name: 'Multi-Class Macro F1', unit: '%', better: 'higher' },
    binaryPrecision: { name: 'Binary Precision', unit: '%', better: 'higher' },
    binaryRecall: { name: 'Binary Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Multi-Class\s+Binary[\s\S]{0,200}Zero-Shot Prompt[\s\S]{0,100}Qwen3-1\.7B/, /Table 2:\s*Performance of sub-10B models/, 3500);
    const rows: LeaderboardRow[] = [];
    let mode: 'Zero-Shot' | 'Chain-of-Thought' | 'Multi-Agent Debate' | 'RAG' | 'LoRA' = 'Zero-Shot';

    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Zero-Shot Prompt\s*$/.test(line)) { mode = 'Zero-Shot'; continue; }
      if (/^\s*Chain-of-Thought Prompt\s*$/.test(line)) { mode = 'Chain-of-Thought'; continue; }
      if (/^\s*Multi-Agent Debate\s*$/.test(line)) { mode = 'Multi-Agent Debate'; continue; }
      if (/^\s*RAG\b/.test(line)) { mode = 'RAG'; continue; }
      if (/^\s*Supervised Fine-Tuning\b/.test(line)) { mode = 'LoRA'; continue; }

      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- +]+?)\s{2,}(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s+(\d\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const metrics = {
        multiClassMacroF1: round(Number(m[2]) * 100, 1),
        binaryPrecision: round(Number(m[6]) * 100, 1),
        binaryRecall: round(Number(m[7]) * 100, 1),
      };
      const score = round(Number(m[5]) * 100, 1);

      if (mode === 'LoRA') {
        rows.push({ model: `${raw.replace(/\s*\+\s*LoRA$/i, '')} (Divergence LoRA)`, score, metrics });
      } else if (mode === 'Multi-Agent Debate') {
        rows.push({ model: guardSnapshot(raw), harness: 'Multi-Agent Debate', score, metrics });
      } else {
        rows.push({ model: guardSnapshot(raw), setting: mode, score, metrics });
      }
    }

    if (rows.length < 15) throw new Error(`health-advice-divergence-detection: expected 15 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
