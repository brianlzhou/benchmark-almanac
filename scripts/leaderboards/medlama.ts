import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2022.acl-long.329.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2110.08173';

function mapEncoderModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (/^BERT$/i.test(s)) return 'BERT-base-uncased';
  return s;
}

export default {
  benchmark: 'medlama',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MedLAMA (ACL 2022, Table 4), licensed under CC BY 4.0.',
  stats: {
    fullAcc1: { name: 'Full Set acc@1', unit: '%', better: 'higher' },
  },
  headline:
    'MedLAMA Full Set acc@10 (%) across off-the-shelf zero-shot generative and mask-average pre-trained language models in Table 4 of the ACL 2022 paper, with Full Set acc@1 in stats. Contrastive-Probe rewiring rows that update model parameters are excluded. BERT uses BERT-base-uncased per Section 5. Higher is better.',
  aliases: {
    'BERT-base-uncased': 'bert-base',
    BioBERT: 'biobert',
    'BART-base': 'bart-base',
    'T5-small': 't5-small',
    'T5-base': 't5-base',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const rows: LeaderboardRow[] = [];

    // Table 4: Off-the-shelf zero-shot Generative PLMs (5) and Mask average encoders (3).
    const sec4 = sliceBetween(text, /Approach\s+PLM\s*\n.*Full Set/i, /Table 4:\s*Performance of different probing approaches/i, 3000);
    const genSec = sliceBetween(sec4, /BART-base/i, /X-FACTR \(Confidence\)/i, 1000);
    let genCount = 0;
    for (const line of genSec.split(/\r?\n/)) {
      const m = line.match(/\b(BART-base|SciFive-base|SciFive-large|T5-small|T5-base)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      genCount++;
      rows.push({
        model: m[1],
        setting: 'Generative',
        score: Number(m[3]),
        metrics: { fullAcc1: Number(m[2]) },
      });
    }
    if (genCount !== 5) throw new Error(`medlama: expected 5 generative rows in Table 4, got ${genCount}`);

    // In Table 4, only Mask average (first 3) and Contrastive-Probe (next 3) have numeric acc@10 for BERT/BlueBERT/BioBERT.
    const bertPairs: { model: string; acc1: number; acc10: number }[] = [];
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(/\b(BERT|BlueBERT|BioBERT)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      bertPairs.push({ model: mapEncoderModel(m[1]), acc1: Number(m[2]), acc10: Number(m[3]) });
    }
    if (bertPairs.length !== 6) {
      throw new Error(`medlama: expected 6 numeric BERT/BlueBERT/BioBERT rows in Table 4, got ${bertPairs.length}`);
    }
    for (const r of bertPairs.slice(0, 3)) {
      rows.push({
        model: r.model,
        setting: 'Mask average',
        score: r.acc10,
        metrics: { fullAcc1: r.acc1 },
      });
    }

    if (rows.length !== 8) throw new Error(`medlama: expected 8 zero-shot Table 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
