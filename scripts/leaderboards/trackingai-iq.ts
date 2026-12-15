// TrackingAI IQ Test (Maxim Lott): Mensa Norway and private Offline Test IQ averages from trackingai.org CSV logs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardModelSnapshot, toIsoDay } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://trackingai.org/IQ';
const LOGS_FEED = 'https://trackingai.org/app/database/proj_IQ/score_logs/iq/daily_logs.csv';
const INFO_FEED = 'https://trackingai.org/app/database/others/ai_models_info.csv';

// Window lengths matching trackingai.org/assets/js/config.js (default 7 latest runs per AI/test).
const MAX_RUNS: Record<string, number> = {
  'GPT-Astra-Ultra-Vision': 3,
  'GPT-Sol-Ultra-Vision': 3,
  'Claude-Fable-Vision': 1,
};

interface RunItem {
  ts: number;
  day: string;
  iq: number;
  rawScore: number;
  responseMs?: number;
  tps?: number;
  outputTokens?: number;
  costPerResp?: number;
}

function parseTrackingDate(s: string): { ts: number; day: string } | null {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}):(\d{2}))?/);
  if (!m) return null;
  const [, mm, dd, yyyy, hh = '00', min = '00', ss = '00'] = m;
  const day = `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  const ts = Date.parse(`${day}T${hh.padStart(2, '0')}:${min}:${ss}Z`);
  return Number.isNaN(ts) ? null : { ts, day };
}

function posNum(s: string | undefined): number | undefined {
  if (!s?.trim()) return undefined;
  const n = Number(s.trim());
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function meanOf(xs: (number | undefined)[]): number | undefined {
  const vals = xs.filter((v): v is number => v !== undefined && Number.isFinite(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : undefined;
}

function cleanModelAndSetting(aiName: string, rawUsed: string | undefined, isVision: boolean): { model: string; setting: string } {
  let candidate = (rawUsed ?? '').split(',')[0].trim() || aiName.trim();
  candidate = candidate.replace(/\s+with vision(?:\/image read)?$/i, '').trim();
  if (isVision) {
    candidate = candidate.replace(/\s*\(vision\)\s*$/i, '').replace(/[-_ ]vision$/i, '').trim();
  }
  candidate = candidate.replace(/\s*\(verbal\)\s*$/i, '').trim();

  // Preserve explicit effort/mode tags from model_used or ai_name so max/thinking/high runs stay distinct.
  // Never strip "-max" from model families where Max is the model tier name (for example Qwen 3.8 Max).
  let mode: string | undefined;
  const modeMatch = candidate.match(/[-_ ](ultra|max|high|thinking|think|non-thinking|extended)$/i);
  if (modeMatch && !(modeMatch[1].toLowerCase() === 'max' && /\bqwen\b/i.test(candidate))) {
    mode = modeMatch[1].toLowerCase() === 'think' ? 'thinking' : modeMatch[1].toLowerCase();
    candidate = candidate.slice(0, modeMatch.index).trim();
  } else {
    const aiMode = aiName.replace(/[-_ ]?vision$/i, '').match(/[-_ ](ultra|max|high|thinking|think|extended)$/i);
    if (aiMode && !(aiMode[1].toLowerCase() === 'max' && /\bqwen\b/i.test(candidate))) {
      mode = aiMode[1].toLowerCase() === 'think' ? 'thinking' : aiMode[1].toLowerCase();
    }
  }

  const baseSetting = isVision ? 'vision' : 'verbal';
  const setting = mode ? `${baseSetting}, ${mode}` : baseSetting;
  return { model: guardModelSnapshot(candidate || aiName.trim()), setting };
}

const board: Leaderboard = {
  benchmark: 'trackingai-iq',
  url: URL,
  feed: LOGS_FEED,
  terms: 'TrackingAI publishes these public CSV logs with no robots.txt restrictions. Their site terms apply.',
  headline: 'Mensa Norway IQ averaged over the latest runs for each model on TrackingAI, with the private Offline Test IQ stored as a separate part.',
  aliases: {
    'claude-5.2-fable': 'claude-fable-5-2',
    'claude-5.1-fable': 'claude-fable-5-1',
    'Gemini-Hydrogen': 'gemini-4-hydrogen',
  },
  parts: {
    offlineTest: { name: 'Offline Test', unit: 'score', better: 'higher', note: 'IQ on TrackingAI private unpublished matrix reasoning questions.' },
  },
  stats: {
    rawScore: { name: 'Mensa Norway raw score', unit: 'score', better: 'higher', note: 'Average correct answers out of 35 on Mensa Norway.' },
    responseTime: { name: 'Average response time', unit: 'seconds', better: 'lower' },
    tokensPerSecond: { name: 'Generation speed', unit: 'tokens/s', better: 'higher' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const [logsText, infoText] = await Promise.all([fetchText(LOGS_FEED), fetchText(INFO_FEED)]);
    const logs = parseCsv(logsText);
    const info = parseCsv(infoText);
    const infoByAi = new Map<string, Record<string, string>>();
    for (const r of info) {
      const name = r.ai_name?.trim();
      if (!name) continue;
      if (infoByAi.has(name)) throw new Error('TrackingAI: duplicate model metadata for ' + name);
      infoByAi.set(name, r);
    }

    const parsed: { ai: string; source: 'Mensa Norway' | 'Offline Test'; item: RunItem }[] = [];
    for (const r of logs) {
      const ai = r.ai_name?.trim();
      const source = r.test_source?.trim();
      if (!ai || (source !== 'Mensa Norway' && source !== 'Offline Test')) continue;
      const dt = parseTrackingDate(r.date_time ?? '');
      const rawScore = Number.parseInt(r.test_score ?? '', 10);
      const validScore = Number.parseInt(r.valid_test_score ?? '', 10);
      if (!dt || !Number.isFinite(rawScore)) continue;

      let iq: number;
      if (source === 'Mensa Norway') {
        iq = Math.round(63.5 + 3 * (rawScore - 5.833));
      } else {
        if (!Number.isFinite(validScore)) continue;
        iq = Math.round(63.5 + 3 * 0.8823 * ((validScore - 3) * (35 / 14)));
      }
      parsed.push({
        ai,
        source,
        item: {
          ts: dt.ts,
          day: dt.day,
          iq,
          rawScore,
          responseMs: posNum(r.avg_response_time_ms),
          tps: posNum(r.avg_tokens_per_second),
          outputTokens: posNum(r.avg_output_tokens),
          costPerResp: posNum(r.avg_cost_per_response_usd),
        },
      });
    }

    parsed.sort((a, b) => b.item.ts - a.item.ts);
    const byAi = new Map<string, { mensa: RunItem[]; offline: RunItem[] }>();
    for (const p of parsed) {
      let bucket = byAi.get(p.ai);
      if (!bucket) {
        bucket = { mensa: [], offline: [] };
        byAi.set(p.ai, bucket);
      }
      const cap = MAX_RUNS[p.ai] ?? 7;
      const list = p.source === 'Mensa Norway' ? bucket.mensa : bucket.offline;
      if (list.length < cap) list.push(p.item);
    }

    const rows: LeaderboardRow[] = [];
    for (const [ai, bucket] of byAi) {
      if (!bucket.mensa.length) continue;
      const meta = infoByAi.get(ai);
      // Preserve the publisher's label, including 'Closed Source'. A license name alone cannot establish weight availability.
      const license = meta?.license?.trim();
      const isVision = /(?:^|[^a-z0-9])vision(?:[^a-z0-9]|$)/i.test(ai) || /with vision/i.test(meta?.model_used ?? '');
      const { model, setting } = cleanModelAndSetting(ai, meta?.model_used, isVision);
      const mensaIq = meanOf(bucket.mensa.map((x) => x.iq))!;
      const offlineIq = meanOf(bucket.offline.map((x) => x.iq));
      const rawAvg = meanOf(bucket.mensa.map((x) => x.rawScore));
      const respMs = meanOf(bucket.mensa.map((x) => x.responseMs));
      const tps = meanOf(bucket.mensa.map((x) => x.tps));
      const tokens = meanOf(bucket.mensa.map((x) => x.outputTokens));
      const cost = meanOf(bucket.mensa.map((x) => x.costPerResp));
      const latestDay = toIsoDay(bucket.mensa[0]?.day);

      const metrics: Record<string, number> = {};
      if (offlineIq !== undefined) metrics.offlineTest = offlineIq;
      if (rawAvg !== undefined) metrics.rawScore = rawAvg;
      if (respMs !== undefined) metrics.responseTime = respMs / 1000;
      if (tps !== undefined) metrics.tokensPerSecond = tps;

      rows.push({
        model,
        score: mensaIq,
        setting,
        trials: bucket.mensa.length,
        ...(license && !/^(?:unknown|n\/?a|none|null|[-–—]+)$/i.test(license) ? { license } : {}),
        ...(latestDay ? { date: latestDay } : {}),
        ...(cost !== undefined ? { cost } : {}),
        ...(tokens !== undefined ? { tokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
