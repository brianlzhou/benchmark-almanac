import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.129/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.129.pdf';

const MODEL_MAP: Record<string, string> = {
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Gemma-3-12B': 'Gemma 3 12B',
  'Qwen2.5-14B': 'Qwen2.5-14B',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Mistral-7B': guardSnapshot('Mistral-7B'),
};

const T7_ORDER = [
  'Llama-3.3-70B',
  'Qwen2.5-72B',
  'Gemma-3-12B',
  'Qwen2.5-14B',
  'Llama-3.1-8B',
  'Qwen2.5-7B',
  'Mistral-7B',
] as const;

const DOMAIN_KEYS: Record<string, string> = {
  Psychology: 'psychology',
  Biology: 'biology',
  'Medical Sci.': 'medicalSci',
  'Earth Sci.': 'earthSci',
  Hardware: 'hardware',
  Robotics: 'robotics',
  Drones: 'drones',
  Economics: 'economics',
  Law: 'law',
  Politics: 'politics',
  'Sust. Living': 'sustLiving',
};

const board: Leaderboard = {
  benchmark: 'recor',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 7, 8, and 23 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Macro-averaged Retrieved-mode grounded generation quality score (0 to 1 LLM-Judge average across 11 domains) from Tables 8 and 23, with domain scores from Table 7 in parts and dimension scores plus Oracle and NoRetrieval modes in stats.',
  parts: {
    psychology: { name: 'Psychology', group: 'Domain' },
    biology: { name: 'Biology', group: 'Domain' },
    medicalSci: { name: 'Medical Science', group: 'Domain' },
    earthSci: { name: 'Earth Science', group: 'Domain' },
    hardware: { name: 'Hardware', group: 'Domain' },
    robotics: { name: 'Robotics', group: 'Domain' },
    drones: { name: 'Drones', group: 'Domain' },
    economics: { name: 'Economics', group: 'Domain' },
    law: { name: 'Law', group: 'Domain' },
    politics: { name: 'Politics', group: 'Domain' },
    sustLiving: { name: 'Sustainable Living', group: 'Domain' },
  },
  stats: {
    correctness: { name: 'Correctness', unit: 'score', better: 'higher', note: 'Retrieved-mode generation correctness (0 to 1, Table 23).' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher', note: 'Retrieved-mode generation completeness (0 to 1, Table 23).' },
    relevance: { name: 'Relevance', unit: 'score', better: 'higher', note: 'Retrieved-mode generation relevance (0 to 1, Table 23).' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher', note: 'Retrieved-mode generation coherence (0 to 1, Table 23).' },
    faithfulness: { name: 'Faithfulness', unit: 'score', better: 'higher', note: 'Retrieved-mode generation faithfulness (0 to 1, Table 23).' },
    oracleScore: { name: 'Oracle-retrieval generation', unit: 'score', better: 'higher', note: 'Generation quality given gold oracle documents (Table 8).' },
    noRetrievalScore: { name: 'No-retrieval generation', unit: 'score', better: 'higher', note: 'Closed-book generation quality without retrieval (Table 8).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t78Sec = sliceBetween(text, /Llama-70B\s+Qwen-72B\s+Gemma-12B\s+Qwen-14B/i, /Table\s+7:\s+Generation quality by domain/i, 6000);
    const t23Sec = sliceBetween(text, /Model\s+Corr\s+Comp\s+Rel\s+Coh\s+Faith\s+Avg/i, /Table\s+23:\s+Generation quality by dimension/i, 4000);

    // Parse Table 7 domain scores (left side) and Table 8 Oracle/NoRetrieval (right side)
    const domainScores = new Map<string, Record<string, number>>();
    for (const k of T7_ORDER) domainScores.set(k, {});
    const t8Map = new Map<string, { oracle: number; retr: number; noRetr: number }>();

    for (const line of t78Sec.split(/\r?\n/)) {
      const left = line.slice(0, 96);
      for (const [domLabel, domKey] of Object.entries(DOMAIN_KEYS)) {
        const re = new RegExp(`^\\s*${domLabel.replace('.', '\\.')}\\s+((?:\\.\\d{3}\\s+){6}\\.\\d{3})`);
        const m = left.match(re);
        if (m) {
          const vals = m[1].trim().split(/\s+/).map(Number);
          for (let i = 0; i < T7_ORDER.length; i++) {
            domainScores.get(T7_ORDER[i])![domKey] = vals[i];
          }
          break;
        }
      }
      const right = line.slice(95);
      const rm = right.match(/(Llama-3\.3-70B|Qwen2\.5-72B|Gemma-3-12B|Qwen2\.5-14B|Llama-3\.1-8B|Qwen2\.5-7B|Mistral-7B)\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})/);
      if (rm) {
        t8Map.set(rm[1], { oracle: Number(rm[2]), retr: Number(rm[3]), noRetr: Number(rm[4]) });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t23Sec.split(/\r?\n/)) {
      const left = line.slice(0, 72);
      const m = left.match(/^\s*(Llama-3\.3-70B|Qwen2\.5-72B|Gemma-3-12B|Qwen2\.5-14B|Llama-3\.1-8B|Qwen2\.5-7B|Mistral-7B)\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})\s+(\.\d{3})/);
      if (!m) continue;
      const raw = m[1];
      const metrics: Record<string, number> = {
        ...(domainScores.get(raw) ?? {}),
        correctness: Number(m[2]),
        completeness: Number(m[3]),
        relevance: Number(m[4]),
        coherence: Number(m[5]),
        faithfulness: Number(m[6]),
      };
      const t8 = t8Map.get(raw);
      if (t8) {
        metrics.oracleScore = t8.oracle;
        metrics.noRetrievalScore = t8.noRetr;
      }
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[7]),
        metrics,
      });
    }

    if (rows.length !== 7) {
      throw new Error(`recor: expected 7 LLMs in Table 23, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
