import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.185.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.20494';

export default {
  benchmark: 'matvix',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MatViX (NAACL 2025, Table 4), licensed under CC BY 4.0.',
  parts: {
    t_img_cas: { name: 'Mean CAS (Text+Image)', group: 'Multimodal Config', unit: 'score', better: 'higher' },
    pnc_cas: { name: 'PNC CAS (T-Only)', group: 'Polymer Nanocomposite', unit: 'score', better: 'higher' },
    pnc_f1: { name: 'PNC Composition F1 (T-Only)', group: 'Polymer Nanocomposite', unit: 'score', better: 'higher' },
    pnc_head: { name: 'PNC Headers (T-Only)', group: 'Polymer Nanocomposite', unit: 'score', better: 'higher' },
    pnc_curve: { name: 'PNC Curves (T-Only)', group: 'Polymer Nanocomposite', unit: 'score', better: 'higher' },
    pbd_cas: { name: 'PBD CAS (T-Only)', group: 'Polymer Biodegradation', unit: 'score', better: 'higher' },
    pbd_f1: { name: 'PBD Composition F1 (T-Only)', group: 'Polymer Biodegradation', unit: 'score', better: 'higher' },
    pbd_head: { name: 'PBD Headers (T-Only)', group: 'Polymer Biodegradation', unit: 'score', better: 'higher' },
    pbd_curve: { name: 'PBD Curves (T-Only)', group: 'Polymer Biodegradation', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean Curve Alignment Score (CAS, 0 to 100 scale) averaging Polymer Nanocomposite (PNC) and Polymer Biodegradation (PBD) datasets under the text-only (T-Only) configuration evaluated across all ten models in Table 4 of the MatViX paper (NAACL 2025), with text-plus-image (T+Img) mean CAS included in parts for the eight multimodal VLMs. Higher is better. Exact API model families follow Section 5.1, and undated multi-snapshot API models are guarded.',
  aliases: {
    'Claude-3-Haiku': 'claude-3-haiku',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Mixtral-8x22B-Instruct-v0.1': 'mixtral-8x22b',
    'Llama-3.2-11B-Vision-Instruct-Turbo': 'llama-3-2-11b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /API-based VLMs/i, /Table 4:/i, 6000);
    const store = new Map<string, { tOnly?: number[]; tImg?: number[] }>();
    let currentModel = '';

    const mapModel = (raw: string): string => {
      if (/^Claude 3\.5$/i.test(raw)) return 'Claude 3.5 Sonnet (snapshot unspecified)';
      if (/^Claude 3$/i.test(raw)) return 'Claude-3-Haiku';
      if (/^Gemini 1\.5$/i.test(raw)) return 'Gemini 1.5 Pro (snapshot unspecified)';
      return guardSnapshot(raw);
    };

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.*?)\s+(T-Only|T\+Img)\s+(.+)$/);
      if (m) {
        if (m[1].trim()) currentModel = m[1].trim();
        if (!currentModel) continue;
        const nums = (m[3].match(/\d+\.\d+/g) ?? []).map(Number);
        if (nums.length !== 12) continue;
        const model = mapModel(currentModel);
        if (!store.has(model)) store.set(model, {});
        if (m[2] === 'T-Only') store.get(model)!.tOnly = nums;
        else store.get(model)!.tImg = nums;
        continue;
      }
      const solo = line.match(/^\s*(Mistral-7B-Instruct-v0\.3|Mixtral-8x22B-Instruct-v0\.1)\s*$/);
      if (solo) currentModel = solo[1];
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, cfg] of store) {
      if (!cfg.tOnly) continue;
      const [, , pncF1, pncHead, pncCurve, pncCas, , , pbdF1, pbdHead, pbdCurve, pbdCas] = cfg.tOnly;
      const metrics: Record<string, number> = {
        pnc_cas: pncCas,
        pnc_f1: pncF1,
        pnc_head: pncHead,
        pnc_curve: pncCurve,
        pbd_cas: pbdCas,
        pbd_f1: pbdF1,
        pbd_head: pbdHead,
        pbd_curve: pbdCurve,
      };
      if (cfg.tImg) {
        metrics.t_img_cas = round((cfg.tImg[5] + cfg.tImg[11]) / 2, 2);
      }
      rows.push({
        model,
        score: round((pncCas + pbdCas) / 2, 2),
        metrics,
      });
    }
    if (rows.length !== 10) throw new Error(`matvix: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
