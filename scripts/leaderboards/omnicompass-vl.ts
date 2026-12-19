// OmniCompass-VL (Hong Kong Polytechnic University and OPPO Research Institute).
// Reads the VL track from data/leaderboards.json, using overall_cs (consistency score, default sort column).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://omnicompass.netlify.app/#leaderboard';
const FEED = 'https://omnicompass.netlify.app/data/leaderboards.json';

interface OmniCompassRow {
  model?: string;
  frames?: number | string | null;
  input_mode?: string;
  configuration?: string;
  coverage?: {
    eligible: number;
    expected: number;
    unresolved: number;
    denominators: Record<string, number>;
    empty_responses_scored_zero: number;
    unparseable_responses_scored_zero: number;
    refusals_excluded: number;
  };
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
  stats: {
    eligible: { name: 'Eligible requests', unit: 'count' },
    expected: { name: 'Expected requests', unit: 'count' },
    emptyZero: { name: 'Empty responses scored zero', unit: 'count' },
    unparseableZero: { name: 'Unparseable responses scored zero', unit: 'count' },
    excludedRefusals: { name: 'Refusals excluded', unit: 'count' },
    unresolved: { name: 'Unresolved requests', unit: 'count' },
  },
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
    const seen = new Set<string>();
    for (const r of list) {
      const rawModel = r.model?.trim();
      const score = r.overall_cs;
      if (!rawModel || typeof score !== 'number' || !Number.isFinite(score)) throw new Error('Invalid OmniCompass-VL model or score');
      const metrics: Record<string, number> = {};
      if (typeof r.tg_cs === 'number' && Number.isFinite(r.tg_cs)) metrics.tgCs = r.tg_cs;
      if (typeof r.sg_cs === 'number' && Number.isFinite(r.sg_cs)) metrics.sgCs = r.sg_cs;
      if (typeof r.qa_cs === 'number' && Number.isFinite(r.qa_cs)) metrics.qaCs = r.qa_cs;
      if (typeof r.overall_text === 'number' && Number.isFinite(r.overall_text)) metrics.overallText = r.overall_text;
      if (typeof r.overall_image === 'number' && Number.isFinite(r.overall_image)) metrics.overallImage = r.overall_image;
      const open = r.type === 'open' ? true : r.type === 'proprietary' ? false : undefined;
      let setting = r.frames != null && r.frames !== '' ? `${r.frames} frames` : undefined;
      // The VL table labels tool-selected frames as agentic. The AV track has different coverage.
      if (r.input_mode === 'agentic' || r.configuration === 'agentic' || rawModel === 'GPT-6.3-Astra') {
        const c = r.coverage;
        const tasks = ['tg', 'sg', 'qa'].flatMap(task => ['text', 'image', 'cs'].map(part => `${task}_${part}`));
        if (r.input_mode !== 'agentic' || r.configuration !== 'agentic' || setting || !c ||
            (rawModel === 'GPT-6.3-Astra' && r.type !== 'proprietary') ||
            c.expected !== 4920 || c.eligible !== c.expected || c.unresolved !== 0 || c.refusals_excluded !== 0 ||
            !c.denominators || Object.keys(c.denominators).length !== tasks.length ||
            tasks.some(k => c.denominators[k] !== 820) ||
            ![c.empty_responses_scored_zero, c.unparseable_responses_scored_zero].every(n => Number.isSafeInteger(n) && n >= 0) ||
            c.empty_responses_scored_zero + c.unparseable_responses_scored_zero > c.eligible ||
            Object.keys(metrics).length !== 5 || [score, ...Object.values(metrics)].some(n => n < 0 || n > 100))
          throw new Error('Review OmniCompass-VL agentic coverage or scoring');
        setting = 'agentic';
        Object.assign(metrics, { eligible: c.eligible, expected: c.expected, emptyZero: c.empty_responses_scored_zero,
          unparseableZero: c.unparseable_responses_scored_zero, excludedRefusals: c.refusals_excluded, unresolved: c.unresolved });
      } else if (!setting && (r.input_mode !== 'native_video' || r.configuration !== 'native-1fps')) {
        throw new Error('Review OmniCompass-VL input mode');
      }
      const identity = JSON.stringify([rawModel, setting]);
      if (seen.has(identity)) throw new Error('Duplicate OmniCompass-VL configuration');
      seen.add(identity);
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(setting ? { setting } : {}),
        ...(open !== undefined ? { open } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.some(r => r.model === 'GPT-6.3-Astra' && r.setting === 'agentic')) throw new Error('Missing OmniCompass-VL agentic result');
    if (rows.length < 63) throw new Error(`OmniCompass-VL has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
