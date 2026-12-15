import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.471/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.471.pdf';

const MODEL_MAP: Record<string, string> = {
  Phi4: 'Phi-4',
  'Mistral-small3.2': 'Mistral Small 3.2',
  'Grok-3': 'Grok 3',
  'Llama3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama3.2-3B': 'Llama-3.2-3B-Instruct',
  'Qwen3-1.7B': 'Qwen3-1.7B',
  'Qwen3-4B': 'Qwen3-4B',
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen3-14B': 'Qwen3-14B',
  'Qwen3-32B': 'Qwen3-32B',
  'Deepseek-r1-8B': 'DeepSeek-R1-8B (variant unspecified)',
  'Deepseek-V3.2': 'DeepSeek-V3.2',
  'GPT-oss': 'gpt-oss-20b',
  'GPT-3.5': guardSnapshot('GPT-3.5-Turbo'),
  'GPT-4o-mini': guardSnapshot('GPT-4o-mini'),
  'GPT-4o': guardSnapshot('GPT-4o'),
  'GPT-4.1': 'GPT-4.1',
  'GPT-5.1': 'GPT-5.1',
};

const board: Leaderboard = {
  benchmark: 'personaarena',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 1 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  stats: {
    ka: { name: 'Knowledge Accuracy', unit: 'score', better: 'higher', note: 'Knowledge Accuracy (KA) score on a 1 to 5 scale (Table 1).' },
    ba: { name: 'Behavioral Accuracy', unit: 'score', better: 'higher', note: 'Behavioral Accuracy (BA) score on a 1 to 5 scale (Table 1).' },
    ee: { name: 'Emotional Expression', unit: 'score', better: 'higher', note: 'Emotional Expression (EE) score on a 1 to 5 scale (Table 1).' },
    pt: { name: 'Personality Traits', unit: 'score', better: 'higher', note: 'Personality Traits (PT) score on a 1 to 5 scale (Table 1).' },
    im: { name: 'Immersion', unit: 'score', better: 'higher', note: 'Immersion (IM) score on a 1 to 5 scale (Table 1).' },
    bc: { name: 'Behavioral Coherence', unit: 'score', better: 'higher', note: 'Behavioral Coherence (BC) score on a 1 to 5 scale (Table 1).' },
    ad: { name: 'Adaptability', unit: 'score', better: 'higher', note: 'Adaptability (AD) score on a 1 to 5 scale (Table 1).' },
    ir: { name: 'Interaction Richness', unit: 'score', better: 'higher', note: 'Interaction Richness (IR) score on a 1 to 5 scale (Table 1).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t1Sec = sliceBetween(text, /Table\s+1:\s+Evaluation results\./i, /tagonist’s role-playing performance|For closed-\s*source models/i, 5000);

    const rows: LeaderboardRow[] = [];
    for (const line of t1Sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9._-]+)\s+((?:\d+\.\d+±\.\d+\s+){8}\d+\.\d+±\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      const vals = [...m[2].matchAll(/(\d+\.\d+)±\.\d+/g)].map((x) => Number(x[1]));
      if (vals.length !== 9) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: vals[8],
        metrics: {
          ka: vals[0],
          ba: vals[1],
          ee: vals[2],
          pt: vals[3],
          im: vals[4],
          bc: vals[5],
          ad: vals[6],
          ir: vals[7],
        },
      });
    }

    if (rows.length !== 18) {
      throw new Error(`personaarena: expected 18 models in Table 1, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
