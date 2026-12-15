// MULTI-Benchmark (OpenDFM): multimodal Chinese examination benchmark across 18,000+ questions.
// Reads the live leaderboard JSON at opendfm.github.io/MULTI-Benchmark/leaderboard.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://opendfm.github.io/MULTI-Benchmark/#leaderboard';
const FEED = 'https://opendfm.github.io/MULTI-Benchmark/leaderboard.json';

interface SplitScores {
  Overall?: number | string;
  Education?: Record<string, number | string>;
  Image?: Record<string, number | string>;
  Type?: Record<string, number | string>;
}

interface Entry {
  Model: string;
  Creator?: string;
  Version?: string;
  Url?: string;
  Date?: string;
  '# Paras'?: number | string;
  Form?: string;
  MULTI?: SplitScores;
  'MULTI-Elite'?: SplitScores;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const board: Leaderboard = {
  benchmark: 'multi-benchmark-opendfm',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by OpenDFM under the MIT license in OpenDFM/MULTI-Benchmark.',
  notModels: /^(?:random|most|expert)$/i,
  aliases: {
    'gpt-4-1106-preview': 'gpt-4-turbo-nov-2023',
    'gpt-4-1106-vision-preview': 'gpt-4v',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'gemini-1.0-pro-001': 'gemini-1-0-pro',
    'gemini-2.0-flash': 'gemini-2-0-flash-feb-2025',
    'gemini-2.0-flash-lite': 'gemini-2-0-flash-lite',
    'gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'gemini-2.5-flash-lite-preview-06-17': 'gemini-2-5-flash-lite-jun-2025',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Qwen2-VL-72B-Instruct': 'qwen2-vl-72b-instruct',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-72B-Instruct': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-3B-Instruct': 'qwen2-5-vl-3b',
  },
  parts: {
    elite: { name: 'MULTI-Elite', group: 'Split', unit: '%' },
    juh: { name: 'Junior High', group: 'Education', unit: '%' },
    seh: { name: 'Senior High', group: 'Education', unit: '%' },
    uni: { name: 'University', group: 'Education', unit: '%' },
    driv: { name: 'Driving License', group: 'Education', unit: '%' },
    aat: { name: 'Administrative Aptitude', group: 'Education', unit: '%' },
    ni: { name: 'No Image', group: 'Image', unit: '%' },
    si: { name: 'Single Image', group: 'Image', unit: '%' },
    mi: { name: 'Multi Image', group: 'Image', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const json = await fetchJson<{ data: Entry[] }>(FEED);
    if (!Array.isArray(json.data)) throw new Error('MULTI-Benchmark data array missing');

    const rows: LeaderboardRow[] = [];
    for (const r of json.data) {
      if (!r.Model || !isNum(r.MULTI?.Overall)) continue;
      // Prefer exact Version checkpoint ID when the board provides one
      const ver = r.Version?.trim();
      const hasPinned = !!ver && ver !== '-' && ver.length >= 4 && !/^(?:v\d|unknown|n\/a)$/i.test(ver);
      const rawName = hasPinned ? ver : r.Model.trim();
      // Guard undated multi-snapshot names if Version did not pin a date/checkpoint, and prevent exp-0827 from collapsing onto Sep 2024
      const pinnedDate = hasPinned && (
        /(?:20\d\d|\d{4}|preview|00[12]|1106|0806|1120|0718|03-25|05-20|06-17)/i.test(ver) ||
        (ver === 'gemini-2.0-flash' && r.Date === '2025-02-05')
      );
      const model = ver === 'gemini-1.5-flash-exp-0827'
        ? 'gemini-1.5-flash-exp-0827 (experimental snapshot)'
        : hasPinned && pinnedDate
          ? rawName
          : guardFrontierSnapshot(rawName, false);

      const metrics: Record<string, number> = {};
      if (isNum(r['MULTI-Elite']?.Overall)) metrics.elite = r['MULTI-Elite']!.Overall;
      const edu = r.MULTI?.Education ?? {};
      if (isNum(edu.JuH)) metrics.juh = edu.JuH;
      if (isNum(edu.SeH)) metrics.seh = edu.SeH;
      if (isNum(edu.Uni)) metrics.uni = edu.Uni;
      if (isNum(edu.Driv)) metrics.driv = edu.Driv;
      if (isNum(edu.AAT)) metrics.aat = edu.AAT;
      const img = r.MULTI?.Image ?? {};
      if (isNum(img.NI)) metrics.ni = img.NI;
      if (isNum(img.SI)) metrics.si = img.SI;
      if (isNum(img.MI)) metrics.mi = img.MI;

      const paramsRaw = r['# Paras'];
      const params = typeof paramsRaw === 'number' && paramsRaw > 0
        ? paramsRaw
        : typeof paramsRaw === 'string' && /^\d+(?:\.\d+)?$/.test(paramsRaw.trim())
          ? Number(paramsRaw.trim())
          : undefined;
      const date = r.Date && /^\d{4}-\d{2}-\d{2}$/.test(r.Date.trim()) ? r.Date.trim() : undefined;

      rows.push({
        model,
        score: r.MULTI.Overall,
        date,
        open: r.Form ? /^weight$/i.test(r.Form.trim()) : undefined,
        params,
        link: r.Url && /^https?:\/\//.test(r.Url) ? r.Url : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 50, 'MULTI-Benchmark');
  },
};

export default board;
