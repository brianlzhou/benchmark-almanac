import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-industry.6.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4.1': 'GPT-4.1',
  'GPT-4.1-mini': 'GPT-4.1-mini',
  'GPT-4o': 'GPT-4o',
  'GPT-4o-mini': 'GPT-4o-mini',
  'Claude-3.7-Sonnet': 'Claude 3.7 Sonnet',
  'Claude-3.5-Sonnet': 'Claude 3.5 Sonnet',
  'Claude-3.5-Haiku': 'Claude 3.5 Haiku',
  'Phi-3.5-mini': 'Phi-3.5-mini',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'Medgemma-4B': 'MedGemma-4B',
};

const board: Leaderboard = {
  benchmark: 'epag',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-industry.6/',
  feed: FEED,
  terms: 'Table 1 from the EPAG EACL 2026 Industry Track paper (2026.eacl-industry.6, ACL Anthology, CC BY 4.0).',
  headline: 'Top-1 disease diagnosis accuracy (%) over five-turn clinical pre-consultation dialogues from Table 1, with Top-k accuracy and unweighted and weighted HPI diagnostic guideline comparison scores in stats.',
  stats: {
    topKAcc: { name: 'Top-k Diagnosis Accuracy', unit: '%', better: 'higher' },
    hpiUnweighted: { name: 'HPI Guideline Comparison (Unweighted)', unit: 'score', better: 'higher' },
    hpiWeighted: { name: 'HPI Guideline Comparison (Weighted)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /HPI-Diagnostic Guideline\s+Disease Diagnosis/,
      /Table 1:\s*HPI[–-]diagnostic guideline comparison scores/,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 68).replace(/[\x00-\x1f]/g, ' ');
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const unw = Number(m[2]);
      const wt = Number(m[3]);
      const top1 = Number(m[4]);
      const topK = Number(m[5]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: top1,
        metrics: {
          topKAcc: topK,
          hpiUnweighted: unw,
          hpiWeighted: wt,
        },
      });
    }
    if (rows.length < 11) throw new Error('EPAG Table 1 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
