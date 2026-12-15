import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.415.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.16457';

export default {
  benchmark: 'retrievalqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RetrievalQA (ACL 2024 Findings, Table 1), licensed under CC BY 4.0.',
  parts: {
    vanilla_retrieval: { name: 'Vanilla Retrieval Accuracy', group: 'Vanilla Adaptive', unit: '%', better: 'higher' },
    ta_are_match: { name: 'TA-ARE Match Accuracy', group: 'TA-ARE', unit: '%', better: 'higher' },
    ta_are_retrieval: { name: 'TA-ARE Retrieval Accuracy', group: 'TA-ARE', unit: '%', better: 'higher' },
    always_retrieve_match: { name: 'Always Retrieve Match Accuracy', group: 'Upper Bound', unit: '%', better: 'higher' },
  },
  headline:
    'Match accuracy (%) under Vanilla adaptive retrieval on the full 1,271-question RetrievalQA benchmark in Table 1 of the ACL 2024 Findings paper, with Vanilla retrieval accuracy, TA-ARE adaptive retrieval and match accuracy, and always-retrieve match accuracy in parts. Higher is better. GPT-4* (evaluated on a 250-example subset) is excluded to preserve apples-to-apples comparisons. Exact checkpoints follow Table 4, and undated GPT-3.5-Turbo is guarded.',
  aliases: {
    'microsoft/phi-2': 'phi-2',
    'meta-llama/Llama-2-7b-chat-hf': 'llama-2-chat-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Vanilla §3/i, /Table 1:/i, 2500);
    const leftSec = sec
      .split(/\r?\n/)
      .map((l) => l.slice(0, 68))
      .join('\n');

    const mapName: Record<string, string> = {
      'TinyLlama (1.1B)': 'TinyLlama-1.1B-Chat-v1.0',
      'Phi-2 (2.7B)': 'microsoft/phi-2',
      'Llama-2 (7B)': 'meta-llama/Llama-2-7b-chat-hf',
      'GPT-3.5': 'GPT-3.5-Turbo (snapshot unspecified)',
    };

    const parts = leftSec.split(/Ours TA-ARE/i);
    if (parts.length < 2) throw new Error('retrievalqa: TA-ARE split not found');
    const vanPart = parts[0];
    const taPart = parts[1];

    const van = new Map<string, number[]>();
    for (const line of vanPart.split(/\r?\n/)) {
      const m = line.match(/^\s*(TinyLlama \(1\.1B\)|Phi-2 \(2\.7B\)|Llama-2 \(7B\)|GPT-3\.5)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      van.set(m[1], [Number(m[2]), Number(m[3]), Number(m[4])]);
    }

    const ta = new Map<string, number[]>();
    const taLines = taPart.split(/\r?\n/);
    // TinyLlama and Phi-2 have split lines in TA-ARE layout; parse sequentially
    const taVals = [...taPart.matchAll(/(\d+\.\d+)\(\+\d+\.\d+\)/g)].map((m) => Number(m[1]));
    const taModels = ['TinyLlama (1.1B)', 'Phi-2 (2.7B)', 'Llama-2 (7B)', 'GPT-3.5'];
    if (taVals.length >= 8) {
      for (let i = 0; i < 4; i++) {
        ta.set(taModels[i], [taVals[i * 2], taVals[i * 2 + 1]]);
      }
    }
    // Verify Llama-2 and GPT-3.5 explicit lines override cleanly
    for (const line of taLines) {
      const m = line.match(/^\s*(Llama-2 \(7B\)|GPT-3\.5)\s+(\d+\.\d+)\([^)]+\)\s+(\d+\.\d+)\([^)]+\)/);
      if (m) ta.set(m[1], [Number(m[2]), Number(m[3])]);
    }
    // Check TinyLlama and Phi-2 exact pairs (L227=54.1, L228=95.5, L229=19.0, L230=36.0 -> ret1, ret2, mat1, mat2)
    const splitNums = [...taPart.slice(0, taPart.indexOf('Llama-2')).matchAll(/(\d+\.\d+)\(\+\d+\.\d+\)/g)].map((m) =>
      Number(m[1]),
    );
    if (splitNums.length === 4) {
      ta.set('TinyLlama (1.1B)', [splitNums[0], splitNums[2]]);
      ta.set('Phi-2 (2.7B)', [splitNums[1], splitNums[3]]);
    }

    const rows: LeaderboardRow[] = [];
    for (const raw of taModels) {
      const v = van.get(raw);
      const t = ta.get(raw);
      if (!v || !t) continue;
      rows.push({
        model: mapName[raw],
        score: v[1],
        metrics: {
          vanilla_retrieval: v[0],
          ta_are_match: t[1],
          ta_are_retrieval: t[0],
          always_retrieve_match: v[2],
        },
      });
    }
    if (rows.length !== 4) throw new Error(`retrievalqa: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
