import { pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.356.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.16315';

export default {
  benchmark: 'finer-vlm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Finer (EMNLP 2024, Table 1), licensed under CC BY 4.0.',
  parts: {
    direct_super: { name: 'Direct Superordinate EM', group: 'Direct', unit: '%', better: 'higher' },
    direct_coarse: { name: 'Direct Coarse EM', group: 'Direct', unit: '%', better: 'higher' },
    cot0_fine: { name: 'CoT (0-shot) Fine EM', group: 'Prompting Variants', unit: '%', better: 'higher' },
    cot3_fine: { name: 'CoT (3-shot) Fine EM', group: 'Prompting Variants', unit: '%', better: 'higher' },
    attrseek_coarse: { name: 'AttrSeek Coarse EM', group: 'AttrSeek', unit: '%', better: 'higher' },
    attrseek_fine: { name: 'AttrSeek Fine EM', group: 'AttrSeek', unit: '%', better: 'higher' },
  },
  headline:
    'Fine-level exact-match classification accuracy (%) on the iNaturalist subset under direct prompting in Table 1 of the Finer paper (EMNLP 2024), with superordinate/coarse direct scores and CoT/AttrSeek elicitive prompting scores in parts. Higher is better. Exact Vicuna backbones follow Appendix Table 6, and undated GPT-4V is guarded.',
  aliases: {
    'LLaVA-1.5 (13B)': 'llava-v1-5-13b',
    'InstructBLIP (13B)': 'instructblip-vicuna-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /LLaVA-1\.5 \(13B\)\s+96\./i, /Table 1:/i, 2500);
    const store = new Map<
      string,
      { direct?: number[]; cot0?: number[]; cot3?: number[]; attrseek?: number[] }
    >();
    let cur = '';
    for (const line of sec.split(/\r?\n/)) {
      const mBase = line.match(/(LLaVA-1\.5 \(13B\)|InstructBLIP \(13B\)|GPT-4V)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (mBase) {
        cur = mBase[1] === 'GPT-4V' ? 'GPT-4V (snapshot unspecified)' : mBase[1];
        store.set(cur, { direct: [Number(mBase[2]), Number(mBase[3]), Number(mBase[4])] });
        continue;
      }
      if (!cur) continue;
      const mSub = line.match(/\+\s*(CoT \(0-shot\)|CoT \(3-shot\)|ATTR\s*S\s*EEK)\s+-\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!mSub) continue;
      const rec = store.get(cur)!;
      const vals = [Number(mSub[2]), Number(mSub[3])];
      if (mSub[1] === 'CoT (0-shot)') rec.cot0 = vals;
      else if (mSub[1] === 'CoT (3-shot)') rec.cot3 = vals;
      else rec.attrseek = vals;
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, d] of store) {
      if (!d.direct || !d.cot0 || !d.cot3 || !d.attrseek) continue;
      rows.push({
        model,
        score: d.direct[2],
        metrics: {
          direct_super: d.direct[0],
          direct_coarse: d.direct[1],
          cot0_fine: d.cot0[1],
          cot3_fine: d.cot3[1],
          attrseek_coarse: d.attrseek[0],
          attrseek_fine: d.attrseek[1],
        },
      });
    }
    if (rows.length !== 3) throw new Error(`finer-vlm: expected 3 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
