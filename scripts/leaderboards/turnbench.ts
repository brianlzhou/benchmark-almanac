// TurnBench v1 overall recall percentages from the legacy v1 dataset embedded in the Next.js leaderboard bundle
// (the homepage now defaults to v2 AUC while keeping v1 recall unchanged as a legacy track).
// False-positive rate and median latency remain separate; high-FPR systems are retained with qualification labels.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = "https://turnbench.sesame.com/";

const DISPLAY_NAMES: Record<string, string> = {
  vap: 'Voice Activity Projection',
  rms_vad: 'RMS Energy VAD',
  gemini_vad: 'Gemini 3.1 Live',
  moshi_vad: 'Moshi',
  openai_server_vad: 'OpenAI Realtime (Server VAD)',
  openai_semantic_vad: 'OpenAI Realtime (Semantic VAD)',
  smart_turn_v3: 'Smart Turn v3',
  gpt_live_1: 'OpenAI GPT-Live-1',
  vad_logistic: 'VAD-only (logistic)',
};

const ACRONYMS: Record<string, string> = {
  vad: 'VAD', vap: 'VAP', rms: 'RMS', wavlm: 'WavLM', openai: 'OpenAI', espnet: 'ESPnet', kyutai: 'Kyutai', mimi: 'Mimi',
};

function prettyModel(id: string): string {
  if (DISPLAY_NAMES[id]) return DISPLAY_NAMES[id];
  const cap = (w: string) => (w ? ACRONYMS[w] ?? w[0].toUpperCase() + w.slice(1) : w);
  const [base, variant] = id.split('/');
  const label = base.split('_').map(cap).join(' ');
  return variant ? `${label} (${cap(variant)})` : label;
}

interface EotMetric {
  recall: number | null;
  fp_rate: number | null;
  latency_ms?: { p50: number | null };
}
interface TurnBenchEntry {
  model: string;
  display_name?: string;
  organization?: string;
  submitted?: string;
  writeup_url?: string;
  eot?: EotMetric;
}

function parseJsObject<T>(src: string, start: number): T {
  let depth = 0;
  let quoted = false;
  let end = -1;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '\\') i++;
      else if (c === '"') quoted = false;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) throw new Error('Unterminated TurnBench JS literal');
  const parts = src.slice(start, end).split(/("(?:\\.|[^"\\])*")/g);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i]
      .replace(/([{,]\s*)([A-Za-z0-9_$]+)\s*:/g, '$1"$2":')
      .replace(/([:,\[]\s*)(-?)\.(\d)/g, '$1$20.$3')
      .replace(/,(\s*[}\]])/g, '$1');
  }
  return JSON.parse(parts.join('')) as T;
}

const board: Leaderboard = {
  benchmark: "turnbench",
  url: FEED,
  feed: `${FEED} (legacy v1 dataset in Next.js bundle)`,
  terms: 'The benchmark authors publish this public feed; their source license and site terms apply.',
  aliases: { 'Gemini 3.1 Live': 'gemini-3-1-flash-live' },
  stats: {
    falsePositiveRate: { name: 'False positive rate', unit: '%', better: 'lower' },
    latency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const chunks = [...new Set([...html.matchAll(/src="([^"]*\/_next\/static\/chunks\/[^"]+\.js[^"]*)"/g)].map((m) => new URL(m[1], FEED).href))];
    let js = '';
    for (const chunkUrl of chunks) {
      const body = await fetchText(chunkUrl);
      if (body.includes('mundo-ai/turn-benchmark-test-golden') && body.includes('test_fp_bound')) {
        js = body;
        break;
      }
    }
    if (!js) throw new Error('Missing TurnBench v1 data chunk');

    const baseMatch = js.match(/JSON\.parse\('(\{"split":"test","dataset":"mundo-ai\/turn-benchmark-test-golden"[\s\S]*?)'\)/);
    if (!baseMatch) throw new Error('Missing TurnBench v1 base results');
    const base = JSON.parse(baseMatch[1]) as { test_fp_bound?: number; fp_budget?: number; models: TurnBenchEntry[] };
    const fpBound = base.test_fp_bound ?? (base.fp_budget ? base.fp_budget * 1.5 : 0.15);

    const submissions: TurnBenchEntry[] = [];
    for (const m of js.matchAll(/\{submissions:\[/g)) {
      const parsed = parseJsObject<{ submissions: TurnBenchEntry[] }>(js, m.index!);
      if (parsed.submissions.some((s) => s.eot && typeof s.eot.recall === 'number')) {
        submissions.push(...parsed.submissions);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const entry of [...base.models, ...submissions]) {
      const eot = entry.eot;
      if (!eot || eot.recall == null || eot.fp_rate == null || eot.latency_ms?.p50 == null) continue;
      if (![eot.recall, eot.fp_rate, eot.latency_ms.p50].every(Number.isFinite)) continue;
      const model = (entry.display_name || prettyModel(entry.model)).replace(/†/g, '').trim();
      rows.push({
        model,
        score: Number((eot.recall * 100).toFixed(1)),
        setting: 'Overall' + (eot.fp_rate > fpBound ? '; FPR above qualification threshold' : ''),
        ...(entry.submitted ? { date: entry.submitted } : {}),
        ...(entry.organization ? { submitter: entry.organization } : {}),
        ...(entry.writeup_url ? { link: entry.writeup_url } : {}),
        metrics: {
          falsePositiveRate: Number((eot.fp_rate * 100).toFixed(1)),
          latency: Number((eot.latency_ms.p50 / 1000).toFixed(3)),
        },
      });
    }
    if (!rows.length) throw new Error('Missing TurnBench rows');
    return rows;
  },
};
export default board;
