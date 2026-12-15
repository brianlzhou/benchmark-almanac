import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.acl-long.694.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.15491';

export default {
  benchmark: 'api-blend',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from API-BLEND (ACL Anthology 2024.acl-long.694, Table 3), licensed under CC BY 4.0.',
  parts: {
    seqAtis: { name: 'SeqATIS API-F1', unit: '%', better: 'higher' },
    seqSnips: { name: 'SeqSNIPS API-F1', unit: '%', better: 'higher' },
    seqSgd: { name: 'SeqSGD API-F1', unit: '%', better: 'higher' },
    seqMultiWoz: { name: 'SeqMultiWOZ API-F1', unit: '%', better: 'higher' },
    seqTopV2: { name: 'SeqTopV2 API-F1', unit: '%', better: 'higher' },
  },
  stats: {
    parameterF1: { name: 'Weighted Avg Parameter-F1', unit: '%', better: 'higher' },
    lcsF1: { name: 'Weighted Avg LCS-F1', unit: '%', better: 'higher' },
  },
  headline:
    'Weighted average API-F1 (%) across the five in-distribution API-BLEND test datasets in Table 3 of the API-BLEND paper (ACL 2024), covering the 3-shot non-fine-tuned models and the unified all-data fine-tuned models while excluding per-dataset fine-tuned checkpoints. Scores are scaled from 0..1 to 0..100. Higher is better. LLaMA-2-70B does not specify base vs chat variant and remains unmatched.',
  aliases: {
    'Falcon-180B': 'falcon-180b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /FT Types\s+Models\s+SeqATIS/i, /Table 3:\s*Evaluation Results on In-Distribution/i, 4000);
    const parsed: { label: string; triples: [number, number, number][] }[] = [];
    const tripleRe = /(\d+\.\d+)\s*\|\s*(\d+\.\d+)\s*\|\s*(\d+\.\d+)/g;
    for (const line of sec.split(/\r?\n/)) {
      const triples: [number, number, number][] = [];
      let m: RegExpExecArray | null;
      tripleRe.lastIndex = 0;
      let firstIdx = -1;
      while ((m = tripleRe.exec(line)) !== null) {
        if (firstIdx < 0) firstIdx = m.index;
        triples.push([Number(m[1]), Number(m[2]), Number(m[3])]);
      }
      if (triples.length !== 6) continue;
      const prefix = line
        .slice(0, firstIdx)
        .replace(/^\s*(?:No FT|FT w\. all data|FT w\. dataset|mentioned|in the column)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      parsed.push({ label: prefix, triples });
    }
    // Table 3 has 12 rows: 0..2 No FT, 3..6 per-dataset FT (skip), 7..11 FT w. all data.
    if (parsed.length !== 12) throw new Error(`api-blend: expected 12 rows in Table 3, got ${parsed.length}`);
    const pct = (v: number) => round(v * 100, 1);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 12; i++) {
      if (i >= 3 && i <= 6) continue;
      const { label, triples } = parsed[i];
      const fixed = label
        .replace(/^Facon-40B$/i, 'Falcon-40B')
        .replace(/^MPT-30b$/i, 'MPT-30B');
      const model =
        i >= 7
          ? `${fixed} +API-BLEND-SFT`
          : /^LLaMA-2-70B$/i.test(fixed)
            ? 'Llama-2-70B (variant unspecified)'
            : guardSnapshot(fixed);
      const [atis, snips, sgd, multiwoz, topv2, wavg] = triples;
      rows.push({
        model,
        score: pct(wavg[0]),
        metrics: {
          seqAtis: pct(atis[0]),
          seqSnips: pct(snips[0]),
          seqSgd: pct(sgd[0]),
          seqMultiWoz: pct(multiwoz[0]),
          seqTopV2: pct(topv2[0]),
          parameterF1: pct(wavg[1]),
          lcsF1: pct(wavg[2]),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`api-blend: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
