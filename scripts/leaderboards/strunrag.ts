import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.955.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-8B': 'Qwen3-8B',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Llama3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama3.1-70B': 'Llama-3.1-70B-Instruct',
};

const mean6 = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / 6, 2);

const board: Leaderboard = {
  benchmark: 'strunrag',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.955/',
  feed: FEED,
  terms: 'Table 4 from the StruNRAG Findings of ACL 2026 paper (2026.findings-acl.955, ACL Anthology, CC BY 4.0).',
  headline: 'Mean QA F1 (%) under OCR-induced structural noise averaged across Chinese and English datasets and three noise types (LInsert, PInterl, LInterl) from Table 4 (Generation and End-to-End stages), with per-subset noisy F1 in parts and clean ground-truth mean F1 in stats.',
  harnesses: 'system',
  parts: {
    zhLInsert: { name: 'Chinese Line Insertion', group: 'Chinese (PD)', unit: '%' },
    zhPInterl: { name: 'Chinese Paragraph Interleaving', group: 'Chinese (PD)', unit: '%' },
    zhLInterl: { name: 'Chinese Line Interleaving', group: 'Chinese (PD)', unit: '%' },
    enLInsert: { name: 'English Line Insertion', group: 'English (NYT)', unit: '%' },
    enPInterl: { name: 'English Paragraph Interleaving', group: 'English (NYT)', unit: '%' },
    enLInterl: { name: 'English Line Interleaving', group: 'English (NYT)', unit: '%' },
  },
  stats: {
    cleanGtF1: { name: 'Clean Ground-Truth Mean F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /B\.\s*Generation \(F1\)/,
      /Table 4:\s*The impact of three categories of structural noise/,
      3500,
    );

    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];
    // Each entry spans 3 lines: Noisy scores, Model/Pipeline label, GT scores.
    let pendingNoisy: number[] | null = null;
    let pendingLabel = '';
    for (const line of lines) {
      const nm = line.match(
        /^\s*(Noisy|GT)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (nm) {
        const vals = nm.slice(2, 8).map(Number);
        if (nm[1] === 'Noisy') {
          pendingNoisy = vals;
          pendingLabel = '';
        } else if (nm[1] === 'GT' && pendingNoisy && pendingLabel) {
          const metrics = {
            zhLInsert: pendingNoisy[0],
            zhPInterl: pendingNoisy[1],
            zhLInterl: pendingNoisy[2],
            enLInsert: pendingNoisy[3],
            enPInterl: pendingNoisy[4],
            enLInterl: pendingNoisy[5],
            cleanGtF1: mean6(vals),
          };
          const score = mean6(pendingNoisy);
          const pair = pendingLabel.match(/^(BGE-M3|BM25)\s*×\s*(.+)$/);
          if (pair) {
            const ret = pair[1];
            const gen = guardSnapshot(MODEL_MAP[pair[2].trim()] ?? pair[2].trim());
            if (ret === 'BGE-M3') {
              rows.push({
                model: gen,
                harness: 'Dense RAG',
                models: [gen, 'BGE-M3'],
                score,
                metrics,
              });
            } else {
              rows.push({
                model: gen,
                harness: 'BM25 RAG',
                score,
                metrics,
              });
            }
          } else {
            rows.push({
              model: guardSnapshot(MODEL_MAP[pendingLabel] ?? pendingLabel),
              score,
              metrics,
            });
          }
          pendingNoisy = null;
          pendingLabel = '';
        }
        continue;
      }
      const trimmed = line.trim();
      if (pendingNoisy && trimmed && !/^[BC]\.\s/.test(trimmed)) {
        pendingLabel = trimmed;
      }
    }
    if (rows.length < 8) throw new Error('StruNRAG Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
