import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.27571';

// Table 10 maps the short names in Tables 1 and 2 to full model identifiers.
// GVE-3B and GVE-7B are the authors' LoRA fine-tuned models on Qwen2.5-VL and remain unmapped.
const FULL_NAME: Record<string, string> = {
  'LanguageBind': 'LanguageBind-Video-Huge-V1.5',
  'InternVideo2-1B': 'InternVideo2-Stage2-1B',
  'InternVideo2-6B': 'InternVideo2-Stage2-6B',
  'GME-2B': 'gme-Qwen2-VL-2B-Instruct',
  'Unite-2B': 'Unite-Base-Qwen2-VL-2B',
  'VLM2Vec-V2': 'VLM2Vec-V2.0',
  'BGE-VL': 'BGE-VL-v1.5-mmeb',
  'UniME-7B': 'UniME-LLaVA-OneVision-7B',
  'B3-7B': 'B3-Qwen2-7B',
  'GME-7B': 'gme-Qwen2-VL-7B-Instruct',
  'Unite-7B': 'Unite-Base-Qwen2-VL-7B',
};

const T0_KEYS = [
  'msrvtt',
  'didemo',
  'crbG',
  'crbS',
  'vdcO',
  'crbT',
  'cmrb',
  'dreamE',
] as const;

const T1_KEYS = [
  'lovrTh',
  'pevK',
  'lovrV',
  'vdcD',
  'msTi',
  'msTv',
  'msrvttI2v',
  'lovrC2v',
] as const;

const T2_KEYS = [
  'abilityTxt',
  'abilityCmp',
  'abilityVis',
  'domainCg',
  'domainFg',
  'domainLc',
  'subSpatial',
  'subTemporal',
  'subPartial',
] as const;

export default {
  benchmark: 'uvrb',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UVRB (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 1 and 2.`,
  headline:
    'Average retrieval score (%, scaled from 0 to 1) across all 16 UVRB video retrieval datasets in Table 1, with per-dataset recall and precision scores and Table 2 ability dimensions in parts.',
  parts: {
    msrvtt: { name: 'MSRVTT (R@1)', group: 'Dataset' },
    didemo: { name: 'DiDeMo (R@1)', group: 'Dataset' },
    crbG: { name: 'CaReBench-General (R@1)', group: 'Dataset' },
    crbS: { name: 'CaReBench-Spatial (R@1)', group: 'Dataset' },
    vdcO: { name: 'VDC-Object (R@1)', group: 'Dataset' },
    crbT: { name: 'CaReBench-Temporal (R@1)', group: 'Dataset' },
    cmrb: { name: 'CameraBench (R@10)', group: 'Dataset' },
    dreamE: { name: 'DREAM-1K-Event (R@1)', group: 'Dataset' },
    lovrTh: { name: 'LoVR-Theme2Clip (R@10)', group: 'Dataset' },
    pevK: { name: 'PEV-Keyword (R@1)', group: 'Dataset' },
    lovrV: { name: 'LoVR-Video (R@1)', group: 'Dataset' },
    vdcD: { name: 'VDC-Detailed (R@1)', group: 'Dataset' },
    msTi: { name: 'MomentSeeker Text-Image (P@1)', group: 'Dataset' },
    msTv: { name: 'MomentSeeker Text-Video (P@1)', group: 'Dataset' },
    msrvttI2v: { name: 'MSRVTT Image-to-Video (R@1)', group: 'Dataset' },
    lovrC2v: { name: 'LoVR Clip-to-Video (R@1)', group: 'Dataset' },
    abilityTxt: { name: 'Textual Query (TXT)', group: 'Query Type' },
    abilityCmp: { name: 'Composed Query (CMP)', group: 'Query Type' },
    abilityVis: { name: 'Visual Query (VIS)', group: 'Query Type' },
    domainCg: { name: 'Coarse-Grained (CG)', group: 'Domain' },
    domainFg: { name: 'Fine-Grained (FG)', group: 'Domain' },
    domainLc: { name: 'Long-Context (LC)', group: 'Domain' },
    subSpatial: { name: 'Spatial (S)', group: 'Sub-domain' },
    subTemporal: { name: 'Temporal (T)', group: 'Sub-domain' },
    subPartial: { name: 'Partially Relevant (PR)', group: 'Sub-domain' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1Parts = tables.filter((t) => /Table\s*1\b/i.test(t.caption) && /datasets of UVRB/i.test(t.caption));
    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /specific abilities/i.test(t.caption));
    if (t1Parts.length < 2 || !t2) throw new Error('uvrb: expected Table 1 (2 subtables) and Table 2');

    const t1a = t1Parts[0];
    const t1b = t1Parts[1];
    const extraByModel = new Map<string, Record<string, number>>();
    for (const r of t1b.rows.slice(2)) {
      const m = (r[0] ?? '').trim();
      if (!m || isRefRow(m)) continue;
      const rec: Record<string, number> = {};
      for (let i = 0; i < T1_KEYS.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) rec[T1_KEYS[i]] = round(v * 100, 1);
      }
      extraByModel.set(m, rec);
    }

    const t2ByModel = new Map<string, Record<string, number>>();
    for (const r of t2.rows.slice(2)) {
      const m = (r[0] ?? '').trim();
      if (!m || isRefRow(m)) continue;
      const rec: Record<string, number> = {};
      for (let i = 0; i < T2_KEYS.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) rec[T2_KEYS[i]] = round(v * 100, 1);
      }
      t2ByModel.set(m, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1a.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < T0_KEYS.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[T0_KEYS[i]] = round(v * 100, 1);
      }
      Object.assign(metrics, extraByModel.get(raw) ?? {}, t2ByModel.get(raw) ?? {});

      rows.push({
        model: FULL_NAME[raw] ?? raw,
        score: round(avg * 100, 1),
        metrics,
      });
    }

    if (rows.length < 16) throw new Error(`uvrb: expected 16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
