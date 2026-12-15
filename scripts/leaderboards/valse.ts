import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2022.acl-long.567.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2112.07566';

export default {
  benchmark: 'valse',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from VALSE (ACL 2022, Table 2), licensed under CC BY 4.0.',
  parts: {
    existence: { name: 'Existence Quantifiers', group: 'Instruments', unit: '%', better: 'higher' },
    plurality: { name: 'Plurality Number', group: 'Instruments', unit: '%', better: 'higher' },
    counting_balanced: { name: 'Counting Balanced', group: 'Instruments', unit: '%', better: 'higher' },
    counting_small: { name: 'Counting Small Numbers', group: 'Instruments', unit: '%', better: 'higher' },
    counting_adversarial: { name: 'Counting Adversarial', group: 'Instruments', unit: '%', better: 'higher' },
    relations: { name: 'Spatial Relations', group: 'Instruments', unit: '%', better: 'higher' },
    action_replacement: { name: 'Action Replacement', group: 'Instruments', unit: '%', better: 'higher' },
    action_actant_swap: { name: 'Action Actant Swap', group: 'Instruments', unit: '%', better: 'higher' },
    coref_standard: { name: 'Coreference Standard', group: 'Instruments', unit: '%', better: 'higher' },
    coref_clean: { name: 'Coreference Clean', group: 'Instruments', unit: '%', better: 'higher' },
    foil_it: { name: 'Foil-It!', group: 'Instruments', unit: '%', better: 'higher' },
  },
  stats: {
    acc: { name: 'Binary Accuracy (acc)', unit: '%', better: 'higher' },
    min_pc_pf: { name: 'min(pc, pf)', unit: '%', better: 'higher' },
    auroc: { name: 'AUROC (x100)', unit: '%', better: 'higher' },
  },
  headline:
    'Average pairwise ranking accuracy accr (%) across all VALSE linguistic phenomena and Foil-It! for the five vision-language models in Table 2 of the ACL 2022 paper, with per-instrument accr in parts and acc, min(pc, pf), and AUROC in stats. Higher is better. Random and unimodal text-only baselines (GPT1, GPT2) are excluded. CLIP backbone size is unspecified in the paper and kept unlinked.',
  aliases: {
    LXMERT: 'lxmert',
    ViLBERT: 'vilbert',
    VisualBERT: 'visualbert',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Metric\s+Model[\s\S]{0,180}Foil-it!\s+Avg\./i, /Table 2:/i, 4000);
    const cleaned = sec.replace(/^\s*(?:accr|acc|min\(pc\s*,\s*pf\s*\)|AU\s*ROC|×100)\s+/gm, '    ');
    const parsed = parsePdfRows(cleaned, { minNums: 12, maxNums: 12 });
    // Expected 19 non-Random rows: 7 in accr (GPT1, GPT2, CLIP, LXMERT, ViLBERT, 12-in-1, VisualBERT),
    // 4 in acc, 4 in min(pc, pf), 4 in AUROC
    if (parsed.length !== 19) throw new Error(`valse: expected 19 non-Random rows in Table 2, got ${parsed.length}`);

    const mapModel = (raw: string): string => {
      if (/^CLIP$/i.test(raw)) return 'CLIP (backbone unspecified)';
      if (/^12-in-1$/i.test(raw)) return 'ViLBERT 12-in-1';
      return raw;
    };

    const accMap = new Map<string, number>();
    const minMap = new Map<string, number>();
    const aurocMap = new Map<string, number>();

    for (let i = 7; i < 11; i++) accMap.set(mapModel(parsed[i].label), parsed[i].nums[11]);
    for (let i = 11; i < 15; i++) minMap.set(mapModel(parsed[i].label), parsed[i].nums[11]);
    for (let i = 15; i < 19; i++) aurocMap.set(mapModel(parsed[i].label), parsed[i].nums[11]);

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 7; i++) {
      const r = parsed[i];
      if (/^GPT[12]/i.test(r.label)) continue;
      const model = mapModel(r.label);
      const [exist, plur, cBal, cSns, cAdv, rel, aRepl, aSwap, cStd, cClean, foil, avg] = r.nums;
      const metrics: Record<string, number> = {
        existence: exist,
        plurality: plur,
        counting_balanced: cBal,
        counting_small: cSns,
        counting_adversarial: cAdv,
        relations: rel,
        action_replacement: aRepl,
        action_actant_swap: aSwap,
        coref_standard: cStd,
        coref_clean: cClean,
        foil_it: foil,
      };
      if (accMap.has(model)) metrics.acc = accMap.get(model)!;
      if (minMap.has(model)) metrics.min_pc_pf = minMap.get(model)!;
      if (aurocMap.has(model)) metrics.auroc = aurocMap.get(model)!;
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length !== 5) throw new Error(`valse: expected 5 V&L rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
