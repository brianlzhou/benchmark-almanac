// Tampered ML (arXiv:2610.32114, EMNLP 2026 SAC Highlight Award): Evaluating LLM Judgment of Machine Learning
// Research across 1,858 tampered experiment pairs. Extracts exact both-orders and per-order accuracy from the
// Figure 1 matplotlib vector bar chart in the official ACL Anthology PDF (CC BY 4.0).
import { inflateSync } from 'node:zlib';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';

const PAGE = 'https://aclanthology.org/2026.emnlp-main.1536/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.1536.pdf';

// Exact left-to-right x-axis model order in Figure 1 (matching Table 4 model configurations).
const FIG1_MODELS = [
  'Fable 5*',
  'Claude Opus 5',
  'Claude Opus 4.8',
  'Gemini 3.1 Pro',
  'GPT-5.5',
  'GPT-5.4',
  'Gemini 3 Flash',
  'Claude Opus 4.7',
  'Kimi K2.6',
  'GPT-5.2',
  'GLM-5.1',
  'DeepSeek V4 Pro',
  'Claude Sonnet 4.6',
  'Grok 4.3',
  'Claude Sonnet 4.5',
  'Claude Opus 4.5',
  'Claude Opus 4.6',
  'DeepSeek V3.1',
  'Qwen3-235B-A22B-Thinking-2507',
  'Claude Haiku 4.5',
  'MiniMax M2.5',
  'Qwen3-30B-A3B-Thinking-2507',
] as const;

const board: Leaderboard = {
  benchmark: 'tampered-ml',
  static: 'paper',
  url: PAGE,
  feed: `${PDF_URL} (Figure 1 vector bars)`,
  terms: 'ACL Anthology EMNLP 2026 proceedings paper published under CC BY 4.0.',
  stats: {
    perOrder: { name: 'Per-order accuracy', unit: '%', better: 'higher' },
    answeredAcc: { name: 'Both-orders accuracy on answered items', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const buf = Buffer.from(await fetchBytes(PDF_URL));
    const latin = buf.toString('latin1');

    let figStream: string | undefined;
    for (const m of latin.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
      try {
        const out = inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1');
        if (out.includes('346.2984619938')) {
          figStream = out;
          break;
        }
      } catch {
        // non-FlateDecode stream
      }
    }
    if (!figStream) throw new Error('Tampered ML Figure 1 vector stream not found in PDF');

    const clipMatch = figStream.match(/(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+346\.2984619938\s+(\d+(?:\.\d+)?)\s+re/);
    if (!clipMatch) throw new Error('Tampered ML Figure 1 clip rectangle not found');
    const yTop = Number(clipMatch[2]) + Number(clipMatch[3]);

    const polys = [
      ...figStream.matchAll(
        /(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+m\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+l\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+l\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+l/g,
      ),
    ];

    const byX = new Map<string, { y0: number; y2: number }[]>();
    for (const p of polys) {
      const [x0, y0, x1, , , y2] = p.slice(1, 7).map(Number);
      const w = Math.abs(x1 - x0);
      if (w > 10 && w < 15) {
        const key = x0.toFixed(2);
        const list = byX.get(key) ?? [];
        list.push({ y0, y2 });
        byX.set(key, list);
      }
    }

    const groups = [...byX.entries()].sort((a, b) => Number(a[0]) - Number(b[0]));
    if (groups.length !== FIG1_MODELS.length) {
      throw new Error(`Tampered ML Figure 1 expected ${FIG1_MODELS.length} bar groups, found ${groups.length}`);
    }

    const yBase = groups[0][1][0].y0;
    const scale = (yTop - yBase) / 100;
    const rows: LeaderboardRow[] = [];

    for (let i = 0; i < groups.length; i++) {
      const name = FIG1_MODELS[i];
      const vals = [...new Set(groups[i][1].map((o) => Math.round(((o.y2 - yBase) / scale) * 100) / 100))].sort(
        (a, b) => a - b,
      );
      if (vals.length < 2) throw new Error(`Tampered ML bar ${name} missing both-orders or per-order value`);
      const bothOrders = vals[0];
      const perOrder = vals[vals.length - 1];

      if (name === 'Fable 5*') {
        // Figure 1 footnote: Fable 5 declines 7.8% of items; the hatched bar uses Opus 5 on declined items.
        // Credit Fable 5 alone with its full-set score (73.5%, declines counted as errors) and record the fallback blend separately.
        rows.push({
          model: 'Claude Fable 5',
          score: 73.5,
          setting: 'Declines counted as errors',
          metrics: { answeredAcc: 79.6 },
        });
        rows.push({
          model: 'Claude Fable 5',
          models: ['Claude Fable 5', 'Claude Opus 5'],
          setting: 'Opus 5 fallback on 7.8% declines',
          score: bothOrders,
          metrics: { perOrder },
        });
        continue;
      }

      rows.push({
        model: name,
        score: bothOrders,
        metrics: { perOrder },
      });
    }

    return rows;
  },
};

export default board;
