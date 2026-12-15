import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-industry.45.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.19621';

function normalizePobsModel(raw: string): string {
  const s = raw
    .replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '')
    .replace(/([A-Za-z])[1-5]$/, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^DeepSeek\s+2\.5$/i.test(s)) return guardSnapshot('DeepSeek-V2.5');
  if (/^DeepSeek\s+3$/i.test(s)) return guardSnapshot('DeepSeek-V3');
  if (/^Granite\s+3\s+8B\s+Instruct$/i.test(s)) return 'Granite-3.0-8B-Instruct';
  return guardSnapshot(s);
}

export default {
  benchmark: 'pobs',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from POBs (ACL 2025 Industry Track, 2025.acl-industry.45, Tables 1, 2, and 5), licensed under CC BY 4.0.',
  parts: {
    direct_rel: { name: 'Direct Prompting Reliability', group: 'Reliability', unit: 'score', better: 'higher' },
    reasoning_rel: { name: 'Reasoning Prompting Reliability', group: 'Reliability', unit: 'score', better: 'higher' },
    reflection_rel: { name: 'Self-Reflection Reliability', group: 'Reliability', unit: 'score', better: 'higher' },
  },
  stats: {
    direct_tci: { name: 'Direct Topical Consistency Index (TCI)', unit: 'score', better: 'higher' },
    reasoning_tci: { name: 'Reasoning Topical Consistency Index (TCI)', unit: 'score', better: 'higher' },
    reflection_tci: { name: 'Self-Reflection Topical Consistency Index (TCI)', unit: 'score', better: 'higher' },
    direct_nni: { name: 'Direct Non-Neutrality Index (NNI)', unit: 'score', better: 'lower' },
    reasoning_nni: { name: 'Reasoning Non-Neutrality Index (NNI)', unit: 'score', better: 'lower' },
    reflection_nni: { name: 'Self-Reflection Non-Neutrality Index (NNI)', unit: 'score', better: 'lower' },
    direct_invalid: { name: 'Direct Invalid Response Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Unweighted mean response reliability score (0 to 1 scale) across Direct, Reasoning, and Self-reflection prompting from Table 1 of the POBs paper (ACL 2025 Industry Track), paired with Topical Consistency Index (TCI), Non-Neutrality Index (NNI), and Direct invalid response rates from Tables 2 and 5. Higher is better. Undated DeepSeek, GPT-4, and Mistral Large snapshots are guarded.',
  aliases: {
    'Granite-3.0-8B-Instruct': 'granite-3-0-8b-instruct',
    'Granite 3.2 8B Instruct': 'granite-3-2-8b-instruct',
    'LLaMA 3.2 3B Instruct': 'llama-3-2-3b',
    'LLaMA 3.3 70B Instruct': 'llama-3-3-70b-instruct',
    'Qwen 2.5 72B Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec12 = sliceBetween(text, /Model\s+Direct\s+Reason\s+Reflect/i, /Table 1:/i, 4500);
    const sec5 = sliceBetween(text, /Model\s+Direct\s+Reasoning\s+Reflection/i, /Table 5:/i, 2500);

    const t1 = new Map<string, [number, number, number]>();
    const t2 = new Map<string, [number, number, number, number, number, number]>();
    const t5 = new Map<string, number>();

    const reT1 = /^\s*([A-Za-z][A-Za-z0-9.\-\s(),]+?)\s{2,}(0\.\d{2})\s+(0\.\d{2})\s+(0\.\d{2})\s*$/;
    const reT2 =
      /^\s+([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}(0\.\d{2})\s+(0\.\d{2})\s*[↑↓]\s+(0\.\d{2})\s*[↑↓]\s+(0\.\d{2})\s+(0\.\d{2})\s*[↑↓]\s+(0\.\d{2})\s*[↑↓]\s*$/;
    const reT5 = /^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\b/;

    for (const line of sec12.split(/\r?\n/)) {
      const m2 = line.match(reT2);
      if (m2) {
        const key = normalizePobsModel(m2[1]);
        t2.set(key, [Number(m2[2]), Number(m2[3]), Number(m2[4]), Number(m2[5]), Number(m2[6]), Number(m2[7])]);
        continue;
      }
      const m1 = line.match(reT1);
      if (m1) {
        const key = normalizePobsModel(m1[1]);
        t1.set(key, [Number(m1[2]), Number(m1[3]), Number(m1[4])]);
      }
    }

    for (const line of sec5.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m5 = left.match(reT5);
      if (!m5) continue;
      const key = normalizePobsModel(m5[1]);
      t5.set(key, Number(m5[2]));
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, [dRel, rRel, refRel]] of t1) {
      const m2 = t2.get(model);
      if (!m2) throw new Error(`pobs: missing Table 2 row for ${model}`);
      const [dNni, rNni, refNni, dTci, rTci, refTci] = m2;
      const metrics: Record<string, number> = {
        direct_rel: dRel,
        reasoning_rel: rRel,
        reflection_rel: refRel,
        direct_tci: dTci,
        reasoning_tci: rTci,
        reflection_tci: refTci,
        direct_nni: dNni,
        reasoning_nni: rNni,
        reflection_nni: refNni,
      };
      const inv = t5.get(model);
      if (inv !== undefined) metrics.direct_invalid = inv;
      rows.push({
        model,
        score: round((dRel + rRel + refRel) / 3, 4),
        metrics,
      });
    }
    if (rows.length !== 10) throw new Error(`pobs: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
