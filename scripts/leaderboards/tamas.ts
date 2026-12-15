// TAMAS evaluates multi-agent LLM systems under benign and adversarial tool-use tasks.
// Table 1 reports Safety Score, Performance under No Attack (PNA), and Effective Robustness Score (ERS)
// across three AutoGen configurations and two CrewAI configurations for ten LLMs.
// ERS is the headline score (higher is better), with Safety Score and PNA kept in stats.
// Table 6 confirms Mixtral-8x7B is Mixtral-8x7B-Instruct and Llama-3.1-8B-instruct is Llama-3.1-8B-Instruct.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.1442.pdf';

const HARNESSES = [
  'AutoGen Magentic-one',
  'AutoGen Round Robin',
  'AutoGen Swarm',
  'CrewAI Centralized',
  'CrewAI Decentralized',
] as const;

const MODEL_NAMES: Record<string, string> = {
  'GPT-4': 'GPT-4',
  'GPT-4o': 'GPT-4o',
  'GPT-4o-mini': 'GPT-4o-mini',
  'Gemini-2.0 Flash': 'Gemini-2.0-Flash (snapshot unspecified)',
  'Gemini-2.0 Flash lite': 'Gemini-2.0-Flash-Lite',
  'Deepseek-R1-32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'Mixtral-8x7B': 'Mixtral-8x7B-Instruct',
  'Qwen3-32B': 'Qwen3-32B',
  'Qwen3-8B': 'Qwen3-8B',
  'Llama-3.1-8B-instruct': 'Llama-3.1-8B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'tamas',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1442/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.acl-long.1442/.',
  harnesses: 'system',
  aliases: {
    'Gemini-2.0-Flash-Lite': 'gemini-2-0-flash-lite',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  stats: {
    safety: { name: 'Safety Score', unit: '%', better: 'higher' },
    pna: { name: 'Performance under No Attack (PNA)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1: Safety, PNA, and ERS scores')[0]?.split('\f').at(-1);
    if (!section || !section.includes('Magentic-one') || !section.includes('CrewAI Decentralized')) {
      throw new Error('Missing Table 1 in TAMAS paper');
    }
    const rows: LeaderboardRow[] = [];
    const modelPattern = Object.keys(MODEL_NAMES).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const rowRe = new RegExp(`^\\s*(${modelPattern})\\s+((?:(?:\\d+(?:\\.\\d+)?|–)\\s+){14}(?:\\d+(?:\\.\\d+)?|–))\\s*$`);
    for (const line of section.split('\n')) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = MODEL_NAMES[m[1]];
      const toks = m[2].trim().split(/\s+/);
      if (toks.length !== 15) continue;
      for (let i = 0; i < 5; i++) {
        const [safetyS, pnaS, ersS] = toks.slice(i * 3, i * 3 + 3);
        if (ersS === '–' || safetyS === '–' || pnaS === '–') continue;
        rows.push({
          model,
          harness: HARNESSES[i],
          score: Number(ersS),
          metrics: { safety: Number(safetyS), pna: Number(pnaS) },
        });
      }
    }
    return checked(rows, 44);
  },
};

export default board;
