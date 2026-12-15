import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.336.pdf';

const MODEL_HEADERS = new Set(['Qwen2.5-7B-Instruct', 'Qwen3.5-9B', 'Gemma-2-9B-Instruct']);

const board: Leaderboard = {
  benchmark: 'cbm-belief-management',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.336/',
  feed: FEED,
  terms: 'Table 1 from the Contextual Belief Management EMNLP 2026 paper (2026.emnlp-main.336, ACL Anthology, CC BY 4.0).',
  headline: 'Mean diagnostic belief-management failure rate (%, lower is better) averaged across Failed Stay Rate (FSR), Failed Update Rate (FUR), and Failed Isolation Rate (FIR) on both Rule Discovery and Circuit Diagnosis from Table 1, with all six environment-metric failure rates in parts.',
  parts: {
    rdFsr: { name: 'Rule Discovery FSR', unit: '%', better: 'lower' },
    rdFur: { name: 'Rule Discovery FUR', unit: '%', better: 'lower' },
    rdFir: { name: 'Rule Discovery FIR', unit: '%', better: 'lower' },
    cdFsr: { name: 'Circuit Diagnosis FSR', unit: '%', better: 'lower' },
    cdFur: { name: 'Circuit Diagnosis FUR', unit: '%', better: 'lower' },
    cdFir: { name: 'Circuit Diagnosis FIR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Rule Discovery \(RD\)\s+Circuit Diagnosis \(CD\)\s+General/,
      /Table 1:\s*Main diagnostic and cross-task generalization results\./,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const rawLine of sec.split(/\r?\n/)) {
      const trimmed = rawLine.trim();
      if (MODEL_HEADERS.has(trimmed)) {
        currentModel = guardSnapshot(trimmed);
        continue;
      }
      if (!currentModel) continue;
      const m = trimmed.match(
        /^(Vanilla|BT-Prompt|FS BT-Prompt|SFT-RD|SFT-CD|RL-RD|RL-CD)\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\s+(\d+\.\d+)(?:[↓↑]\d+\.\d+%)?\b/,
      );
      if (!m) continue;
      const method = m[1];
      const vals = m.slice(2, 8).map(Number);
      const meanRate = round(vals.reduce((a, b) => a + b, 0) / 6, 2);
      const metrics = {
        rdFsr: vals[0],
        rdFur: vals[1],
        rdFir: vals[2],
        cdFsr: vals[3],
        cdFur: vals[4],
        cdFir: vals[5],
      };
      if (method === 'Vanilla' || method === 'BT-Prompt' || method === 'FS BT-Prompt') {
        const setting =
          method === 'Vanilla'
            ? 'vanilla'
            : method === 'BT-Prompt'
              ? 'belief-track prompt'
              : 'few-shot belief-track prompt';
        rows.push({ model: currentModel, setting, score: meanRate, metrics });
      } else {
        // SFT-RD/CD and RL-RD/CD are fine-tuned checkpoints, never settings on the base model.
        rows.push({ model: `${currentModel} (${method})`, score: meanRate, metrics });
      }
    }
    if (rows.length < 21) throw new Error('CBM Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
