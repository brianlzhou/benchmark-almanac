import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.996.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2401.03855';

export default {
  benchmark: 'pythonsaga',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from PythonSaga (EMNLP 2024 Findings, Table 2), licensed under CC BY 4.0.',
  stats: {
    pass10: {
      name: 'Pass@10',
      unit: '%',
      better: 'higher',
      note: 'Pass@10 execution accuracy (%) with n=20 samples per prompt, converted from 0-to-1 proportions.',
    },
  },
  headline:
    'Pass@1 execution accuracy (%) across all 185 PythonSaga problems in Table 2 of the EMNLP 2024 Findings paper (converted from 0-to-1 proportions to percentages), with Pass@10 in stats. Higher is better. Undated GPT-3.5 and GPT-4 checkpoints are guarded, and base versus instruct variants are kept separate.',
  aliases: {
    'StarCoderBase-7B': 'starcoderbase-7b',
    'StarCoder2-7B': 'starcoder-2-7b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Phi-2': 'phi-2',
    'DeepSeek-Coder-6.7B': 'deepseek-coder-6-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Size\s+Pass@1\s+Pass@10/i, /Table 2:/i, 3000);
    const leftLines = sec.split(/\r?\n/).map((l) => l.slice(0, 56));

    const mapModel = (raw: string, size: string): string => {
      const s = raw.replace(/\s+/g, ' ').trim();
      if (/^StarCoderBase$/i.test(s)) return 'StarCoderBase-7B';
      if (/^StarCoder2$/i.test(s)) return 'StarCoder2-7B';
      if (/^Code Llama$/i.test(s)) return `Code Llama ${size}`;
      if (/^CodeQwen1\.5-Chat$/i.test(s)) return 'CodeQwen1.5-7B-Chat';
      if (/^Nxcode-CQ-orpo$/i.test(s)) return 'Nxcode-CQ-7B-orpo';
      if (/^Mistral-Instruct-v0\.1$/i.test(s)) return 'Mistral-7B-Instruct-v0.1';
      if (/^Code Llama Instruct$/i.test(s)) return `Code Llama ${size} Instruct`;
      if (/^Deepseek Coder Instruct$/i.test(s)) return 'DeepSeek-Coder-6.7B-Instruct';
      if (/^Code Llama Python$/i.test(s)) return `Code Llama ${size} Python`;
      if (/^Llama 3$/i.test(s)) return 'Llama-3-8B-Base';
      if (/^Phi-2$/i.test(s)) return 'Phi-2';
      if (/^OpenCodeInterpreter-DS$/i.test(s)) return 'OpenCodeInterpreter-DS-6.7B';
      if (/^Deepseek Coder$/i.test(s)) return 'DeepSeek-Coder-6.7B';
      if (/^GPT-3\.5$/i.test(s) || /^GPT-4$/i.test(s)) return guardSnapshot(s);
      return s;
    };

    const rows: LeaderboardRow[] = [];
    for (const line of leftLines) {
      const m = line.match(/^\s*(.+?)\s+(7B|6\.7B|2\.7B|8B|13B|NA)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      rows.push({
        model: mapModel(m[1], m[2]),
        score: round(Number(m[3]) * 100, 2),
        metrics: { pass10: round(Number(m[4]) * 100, 2) },
      });
    }
    if (rows.length !== 16) throw new Error(`pythonsaga: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
