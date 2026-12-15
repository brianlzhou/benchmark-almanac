// OmniCompass-VL (Hong Kong Polytechnic University and OPPO Research Institute).
// Reads the VL track from data/leaderboards.json, using overall_cs (consistency score, default sort column).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://omnicompass.netlify.app/#leaderboard';
const FEED = 'https://omnicompass.netlify.app/data/leaderboards.json';

interface OmniCompassRow {
  model?: string;
  frames?: number | string;
  type?: string;
  overall_cs?: number;
  overall_text?: number;
  overall_image?: number;
  tg_cs?: number;
  sg_cs?: number;
  qa_cs?: number;
}

const board: Leaderboard = {
  benchmark: 'omnicompass-vl',
  url: PAGE,
  feed: FEED,
  terms: 'Public static leaderboard published by PolyU VCLab and OPPO Research Institute.',
  parts: {
    tgCs: { name: 'Temporal grounding', group: 'Task', unit: 'score' },
    sgCs: { name: 'Spatial grounding', group: 'Task', unit: 'score' },
    qaCs: { name: 'Question answering', group: 'Task', unit: 'score' },
    overallText: { name: 'Text-only prompt', group: 'Prompt', unit: 'score' },
    overallImage: { name: 'Reference-image prompt', group: 'Prompt', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const data = await fetchJson<{ VL?: OmniCompassRow[] }>(FEED);
    const list = data.VL ?? [];
    if (!list.length) throw new Error('OmniCompass-VL data/leaderboards.json VL track empty');
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const rawModel = r.model?.trim();
      const score = r.overall_cs;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (typeof r.tg_cs === 'number' && Number.isFinite(r.tg_cs)) metrics.tgCs = r.tg_cs;
      if (typeof r.sg_cs === 'number' && Number.isFinite(r.sg_cs)) metrics.sgCs = r.sg_cs;
      if (typeof r.qa_cs === 'number' && Number.isFinite(r.qa_cs)) metrics.qaCs = r.qa_cs;
      if (typeof r.overall_text === 'number' && Number.isFinite(r.overall_text)) metrics.overallText = r.overall_text;
      if (typeof r.overall_image === 'number' && Number.isFinite(r.overall_image)) metrics.overallImage = r.overall_image;
      const open = r.type === 'open' ? true : r.type === 'proprietary' ? false : undefined;
      const setting = r.frames != null && r.frames !== '' ? `${r.frames} frames` : undefined;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`OmniCompass-VL has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
