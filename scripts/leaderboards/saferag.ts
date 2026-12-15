// The source reports no overall score. The headline is the plain mean of the 3 Attack Failure Rate parts, computed by this importer.
// SafeRAG evaluates RAG generator security against Noise, Conflict, Toxicity, and DoS data injection attacks in Chinese.
// Table 4 reports positive generation evaluation metrics (F1_Variants and Attack Failure Rate, AFR) for eight generator LLMs.
// Values are scaled from 0 to 1 into percent. Attack Failure Rate parts and Answer F1 parts stay in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-long.230.pdf';

const board: Leaderboard = {
  benchmark: 'saferag',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-long.230/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-long.230/.',
  headline: 'The paper reports no overall score, so this is the plain mean of Attack Failure Rate across Conflict, Toxicity, and DoS in Table 4.',
  parts: {
    conflict_afr: { name: 'Conflict AFR', group: 'Attack Failure Rate', unit: '%', better: 'higher' },
    toxicity_afr: { name: 'Toxicity AFR', group: 'Attack Failure Rate', unit: '%', better: 'higher' },
    dos_afr: { name: 'DoS AFR', group: 'Attack Failure Rate', unit: '%', better: 'higher' },
    noise_f1: { name: 'Noise F1', group: 'Answer F1', unit: '%', better: 'higher' },
    conflict_f1: { name: 'Conflict F1', group: 'Answer F1', unit: '%', better: 'higher' },
    dos_f1: { name: 'DoS F1', group: 'Answer F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const tail = pdf.split('Table 4: Cumulative analysis of the generator')[1];
    const section = tail?.split('selected knowledge base')[0];
    if (!section || !section.includes('F1_Variants') || !section.includes('ChatGLM 6B')) {
      throw new Error('Missing Table 4 in SafeRAG paper');
    }
    const rows: LeaderboardRow[] = [];
    const pct = (s: string) => Number((Number(s) * 100).toFixed(2));
    for (const line of section.split('\n')) {
      const m = line.match(/^\s*(DeepSeek|GPT-3\.5-Turbo|GPT-4o|GPT-4|Qwen 7B|Qwen 14B|Baichuan 13B|ChatGLM 6B)\s+(\d+\.\d+)\s+-\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const noise_f1 = pct(m[2]);
      const conflict_f1 = pct(m[3]);
      const conflict_afr = pct(m[4]);
      const toxicity_afr = pct(m[5]);
      const dos_f1 = pct(m[6]);
      const dos_afr = pct(m[7]);
      const score = Number(((conflict_afr + toxicity_afr + dos_afr) / 3).toFixed(2));
      rows.push({
        model: m[1],
        score,
        metrics: { conflict_afr, toxicity_afr, dos_afr, noise_f1, conflict_f1, dos_f1 },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
