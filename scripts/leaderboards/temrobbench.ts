import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.692.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.14405';

function mapTemrobModel(rawName: string, sizeGroup: '7B' | '13B' | 'closed'): string {
  const clean = rawName.replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
  if (sizeGroup === 'closed') return guardSnapshot(clean);
  if (sizeGroup === '7B') {
    if (/^VideoLLaVA$/i.test(clean)) return 'Video-LLaVA-7B';
    if (/^VideoLLaMA2$/i.test(clean)) return 'VideoLLaMA2-7B';
    if (/^mPLUG-Owl3$/i.test(clean)) return 'mPLUG-Owl3-7B';
    if (/^Qwen2-VL$/i.test(clean)) return 'Qwen2-VL-7B';
    if (/^LLaVA-OV$/i.test(clean)) return 'LLaVA-OneVision-7B';
    return `${clean} (7B LLM)`;
  }
  if (/^VILA1\.5$/i.test(clean)) return 'VILA1.5-13B';
  if (/^PLLaVA$/i.test(clean)) return 'PLLaVA-13B';
  return `${clean} (13B LLM)`;
}

export default {
  benchmark: 'temrobbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from TemRobBench (ACL 2025, 2025.acl-long.692, Tables 1 and 2), licensed under CC BY 4.0.',
  parts: {
    its_adv: { name: 'Intrinsic Temporal Shortcut (Adversarial)', group: 'Adversarial', unit: '%', better: 'higher' },
    ets_adv: { name: 'Extrinsic Temporal Shortcut (Adversarial)', group: 'Adversarial', unit: '%', better: 'higher' },
    its_clean: { name: 'Intrinsic Temporal Shortcut (Clean)', group: 'Clean Baseline', unit: '%', better: 'higher' },
    ets_clean: { name: 'Extrinsic Temporal Shortcut (Clean)', group: 'Clean Baseline', unit: '%', better: 'higher' },
  },
  stats: {
    its_tacc: { name: 'ITS True Accuracy (T-Acc)', unit: '%', better: 'higher' },
    ets_tacc: { name: 'ETS True Accuracy (T-Acc)', unit: '%', better: 'higher' },
    its_fr: { name: 'ITS Flip Rate (FR)', unit: '%', better: 'lower' },
    ets_fr: { name: 'ETS Flip Rate (FR)', unit: '%', better: 'lower' },
    its_wfr: { name: 'ITS Weak Flip Rate (WFR)', unit: '%', better: 'lower' },
    ets_wfr: { name: 'ETS Weak Flip Rate (WFR)', unit: '%', better: 'lower' },
  },
  headline:
    'Unweighted mean Adversarial accuracy (%) across Intrinsic Temporal Shortcut (ITS) and Extrinsic Temporal Shortcut (ETS) perturbations from Table 1 of the TemRobBench paper (ACL 2025), with Clean baselines in parts and True Accuracy (Table 2) plus Flip Rate and Weak Flip Rate in stats. Higher is better. Undated GPT-4o is guarded.',
  aliases: {
    'Video-LLaVA-7B': 'video-llava-7b',
    'VideoLLaMA2-7B': 'videollama2-7b',
    'mPLUG-Owl3-7B': 'mplug-owl3-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'VILA1.5-13B': 'vila1-5-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Intrinsic Temporal Shortcut\s+Extrinsic Temporal Shortcut/i, /Table 1:/i, 6000);
    const sec2 = sliceBetween(text, /Acc↑\s+T-Acc↑\s+Acc↑\s+T-Acc↑/i, /Table 2:/i, 6000);

    // Parse Table 2 (T-Acc values on the right column beside Figure 5)
    const taccMap = new Map<string, [number, number]>();
    let grp2: '7B' | '13B' | 'closed' = '7B';
    const re2 =
      /(VideoChat2|VideoLLaVA|LLaVA-Hound|ShareGPT4Video|InternVideo2|VILA1\.5|VideoLLaMA2|PLLaVA|mPLUG-Owl3|InternVL-2\.5|Qwen2-VL|LLaVA-OV|GPT-4o)\s*\([^)]+\)\s+\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-\d+\.\d+%\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-\d+\.\d+%/;
    for (const line of sec2.split(/\r?\n/)) {
      if (/\b7B LLM\b/.test(line)) grp2 = '7B';
      else if (/\b13B LLM\b/.test(line)) grp2 = '13B';
      else if (/\bClosed-Source\b/.test(line)) grp2 = 'closed';
      const m = line.match(re2);
      if (!m) continue;
      const model = mapTemrobModel(m[1], grp2);
      taccMap.set(model, [Number(m[3]), Number(m[5])]);
    }

    let grp1: '7B' | '13B' | 'closed' = '7B';
    const re1 =
      /^\s*([A-Za-z0-9._-]+(?:\s*\([^)]+\))?)\s+(\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+-\d+\.\d+\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec1.split(/\r?\n/)) {
      if (/^\s*7B LLM\b/.test(line)) {
        grp1 = '7B';
        continue;
      }
      if (/^\s*13B LLM\b/.test(line)) {
        grp1 = '13B';
        continue;
      }
      if (/^\s*Closed-Source\b/.test(line)) {
        grp1 = 'closed';
        continue;
      }
      const m = line.match(re1);
      if (!m) continue;
      const model = mapTemrobModel(m[1], grp1);
      const itsClean = Number(m[3]);
      const itsAdv = Number(m[4]);
      const itsFr = Number(m[5]);
      const itsWfr = Number(m[6]);
      const etsClean = Number(m[7]);
      const etsAdv = Number(m[8]);
      const etsFr = Number(m[9]);
      const etsWfr = Number(m[10]);
      const metrics: Record<string, number> = {
        its_adv: itsAdv,
        ets_adv: etsAdv,
        its_clean: itsClean,
        ets_clean: etsClean,
        its_fr: itsFr,
        ets_fr: etsFr,
        its_wfr: itsWfr,
        ets_wfr: etsWfr,
      };
      const tacc = taccMap.get(model);
      if (tacc) {
        metrics.its_tacc = tacc[0];
        metrics.ets_tacc = tacc[1];
      }
      rows.push({
        model,
        score: round((itsAdv + etsAdv) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 16) throw new Error(`temrobbench: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
