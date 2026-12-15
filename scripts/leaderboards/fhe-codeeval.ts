import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.600.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.4': 'GPT-5.4',
  'Sonnet-4.6': 'Claude Sonnet 4.6',
  'GLM-5.1': 'GLM-5.1',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'GPT-OSS-120B': 'gpt-oss-120b',
  'Qwen3-Coder-480B-A35B-Instruct': 'Qwen3-Coder-480B-A35B-Instruct',
  'Qwen3.5-35B-A3B': 'Qwen3.5-35B-A3B',
  'Qwen3.5-397B-A17B': 'Qwen3.5-397B-A17B',
};

const board: Leaderboard = {
  benchmark: 'fhe-codeeval',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.600/',
  feed: FEED,
  terms: 'Table 3 from the FHE-CodeEval Findings of EMNLP 2026 paper (2026.findings-emnlp.600, ACL Anthology, CC BY 4.0).',
  headline: 'Overall Pass@1 (%) across all 46 OpenFHE/CKKS tasks from Table 3 under without-feedback and iterative-feedback settings, with per-category Pass@1 in parts and overall Pass@5 in stats.',
  parts: {
    packing: { name: 'Packing-Oriented Operators', unit: '%' },
    approximation: { name: 'Approximation-Oriented Operators', unit: '%' },
    subgraphs: { name: 'Compositional Subgraphs', unit: '%' },
    neuralNetworks: { name: 'Neural-Network Workloads', unit: '%' },
  },
  stats: {
    passAt5: { name: 'Overall Pass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Category\s+Model\s+Pass@1\s+Pass@5/,
      /Table 3:\s*Pass@k results by category and prompt setting\./,
      6000,
    );
    const entries: { raw: string; p1No: number; p1Fb: number; p5No: number; p5Fb: number }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Overall|Packing-Oriented|Operators|Approximation-Oriented|Compositional|Subgraphs|Neural-network workloads)\s+)?([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (/^All models$/i.test(raw) || isRefRow(raw)) continue;
      entries.push({
        raw,
        p1No: Number(m[2]),
        p1Fb: Number(m[3]),
        p5No: Number(m[4]),
        p5Fb: Number(m[5]),
      });
    }
    // 4 blocks of 8 models: Overall (0..7), Packing (8..15), Approximation (16..23), Subgraphs (24..31); Neural-network workloads = 0% for all models.
    if (entries.length !== 32) throw new Error('FHE-CodeEval Table 3 parse incomplete: ' + entries.length);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 8; i++) {
      const ov = entries[i];
      const pk = entries[i + 8];
      const ap = entries[i + 16];
      const sg = entries[i + 24];
      if (ov.raw !== pk.raw || ov.raw !== ap.raw || ov.raw !== sg.raw) {
        throw new Error(`FHE-CodeEval row alignment mismatch at index ${i}: ${ov.raw} vs ${pk.raw}`);
      }
      const model = guardSnapshot(MODEL_MAP[ov.raw] ?? ov.raw);
      rows.push({
        model,
        setting: 'without feedback',
        score: ov.p1No,
        metrics: {
          packing: pk.p1No,
          approximation: ap.p1No,
          subgraphs: sg.p1No,
          neuralNetworks: 0,
          passAt5: ov.p5No,
        },
      });
      rows.push({
        model,
        setting: 'with feedback',
        score: ov.p1Fb,
        metrics: {
          packing: pk.p1Fb,
          approximation: ap.p1Fb,
          subgraphs: sg.p1Fb,
          neuralNetworks: 0,
          passAt5: ov.p5Fb,
        },
      });
    }
    return rows;
  },
};

export default board;
