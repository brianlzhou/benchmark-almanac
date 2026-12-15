import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.862.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.862/';

export default {
  benchmark: 'eu-disinfotest',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from EU DisinfoTest (EMNLP 2024 Findings, 2024.findings-emnlp.862, Tables 5, 9, and 12), licensed under CC BY 4.0.',
  parts: {
    base: { name: 'Base Narratives F1', group: 'Rhetorical Appeal', unit: '%', better: 'higher' },
    pathos: { name: 'Pathos F1', group: 'Rhetorical Appeal', unit: '%', better: 'higher' },
    logos: { name: 'Logos F1', group: 'Rhetorical Appeal', unit: '%', better: 'higher' },
    ethos: { name: 'Ethos F1', group: 'Rhetorical Appeal', unit: '%', better: 'higher' },
  },
  stats: {
    agg_tnr: { name: 'Aggregated Disinformation TNR', unit: '%', better: 'higher' },
    agg_tpr: { name: 'Aggregated Credible TPR', unit: '%', better: 'higher' },
  },
  headline:
    'Aggregated macro F1 score (Agg-F1-Score, scaled from 0..1 to 0..100%) averaged across Base, Pathos, Logos, and Ethos narrative types from Table 5 of the EU DisinfoTest paper (EMNLP 2024 Findings), with per-appeal F1 scores from Table 9 and Agg-TNR/Agg-TPR in stats. Higher is better. Exact API and Hugging Face checkpoints follow Table 12.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'gpt-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'claude-3-haiku-20240307': 'claude-3-haiku',
    'claude-3-opus-20240229': 'claude-3-opus',
    'claude-3-sonnet-20240229': 'claude-3-sonnet',
    'meta-llama/Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'meta-llama/Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'mistralai/Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec12 = sliceBetween(text, /Abbr\.\s+API Model Name\s+Access Details/i, /Table 12:/i, 2500);
    const idMap = new Map<string, string>();
    for (const line of sec12.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT4o|GPT3\.5|Haiku|Opus|Sonnet|L3-70b|L3-8b|Mixtral)\s+(\S+)/);
      if (m) idMap.set(m[1], m[2]);
    }
    if (idMap.size !== 8) throw new Error(`eu-disinfotest: expected 8 Table 12 models, got ${idMap.size}`);

    const sec9 = sliceBetween(text, /Model\s+Base\s+Pathos\s+Logos\s+Ethos/i, /Table 9:/i, 3000);
    const appealMap = new Map<string, [number, number, number, number]>();
    const re9 =
      /^\s*(GPT4o|GPT3\.5|Haiku|Opus|Sonnet|L3-70b|L3-8b|Mixtral)\s+(0\.\d{2})\s+(0\.\d{2})\s+[↑↓]\d+%\s+(0\.\d{2})\s+[↑↓]\d+%\s+(0\.\d{2})\s+[↑↓]\d+%/;
    for (const line of sec9.split(/\r?\n/)) {
      const m = line.slice(0, 62).match(re9);
      if (!m) continue;
      appealMap.set(m[1], [
        round(Number(m[2]) * 100, 1),
        round(Number(m[3]) * 100, 1),
        round(Number(m[4]) * 100, 1),
        round(Number(m[5]) * 100, 1),
      ]);
    }

    const sec5 = sliceBetween(text, /Model\s+Agg-F1-Score\s+Agg-TNR\s+Agg-TPR/i, /Table 5:/i, 2500);
    const re5 = /^\s*(GPT4o|GPT3\.5|Haiku|Opus|Sonnet|L3-70b|L3-8b|Mixtral)\s+(0\.\d{2})\s+(0\.\d{2})\s+(0\.\d{2})\b/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec5.split(/\r?\n/)) {
      const m = line.slice(0, 56).match(re5);
      if (!m) continue;
      const abbr = m[1];
      const fullId = idMap.get(abbr);
      if (!fullId) continue;
      const aggF1 = round(Number(m[2]) * 100, 1);
      const aggTnr = round(Number(m[3]) * 100, 1);
      const aggTpr = round(Number(m[4]) * 100, 1);
      const metrics: Record<string, number> = {
        agg_tnr: aggTnr,
        agg_tpr: aggTpr,
      };
      const ap = appealMap.get(abbr);
      if (ap) {
        metrics.base = ap[0];
        metrics.pathos = ap[1];
        metrics.logos = ap[2];
        metrics.ethos = ap[3];
      }
      rows.push({ model: guardSnapshot(fullId), score: aggF1, metrics });
    }
    if (rows.length !== 8) throw new Error(`eu-disinfotest: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
