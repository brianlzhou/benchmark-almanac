// BananaMind Base Bench 1.1 evaluates small base causal LMs up to 250M parameters by fixed-item Elo.
// Parses the structured MODELS array statically from the Space's script.js without executing JavaScript.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { round, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/BananaMind/BananaMindBench-Leaderboard';
const FEED = 'https://huggingface.co/spaces/BananaMind/BananaMindBench-Leaderboard/raw/main/script.js';

const PARTS = ['language', 'commonsense', 'knowledge', 'context', 'quantitative', 'logic', 'code'] as const;

const board: Leaderboard = {
  benchmark: 'bananamind-base-bench-1-1',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Space published by BananaMind with robots.txt permitting raw file reads.',
  parts: {
    language: { name: 'Language', group: 'Category' },
    commonsense: { name: 'Commonsense', group: 'Category' },
    knowledge: { name: 'Knowledge', group: 'Category' },
    context: { name: 'Context', group: 'Category' },
    quantitative: { name: 'Quantitative', group: 'Category' },
    logic: { name: 'Logic', group: 'Category' },
    code: { name: 'Code', group: 'Category' },
  },
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher', note: 'Prompt completion accuracy across the 350 benchmark items.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const start = js.indexOf('const MODELS = [');
    if (start < 0) throw new Error('BananaMind: MODELS array not found in script.js');
    const end = js.indexOf('\n];', start);
    if (end < 0) throw new Error('BananaMind: MODELS array terminator not found');
    const block = js.slice(start, end);

    // Split top-level object blocks by matching name fields within MODELS.
    const rows: LeaderboardRow[] = [];
    const objRe = /\{\s*name:\s*"([^"]+)"[\s\S]*?(?=\n\s*\{\s*name:|\s*$)/g;
    for (const m of block.matchAll(objRe)) {
      const chunk = m[0];
      const model = m[1].trim();
      const num = (field: string): number | undefined => {
        const fm = chunk.match(new RegExp(`\\b${field}:\\s*(-?[\\d_]+(?:\\.\\d+)?)`));
        if (!fm) return undefined;
        const v = Number(fm[1].replace(/_/g, ''));
        return Number.isFinite(v) ? v : undefined;
      };
      const overall = num('overall');
      if (!model || overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const p of PARTS) {
        const v = num(p);
        if (v !== undefined) metrics[p] = v;
      }
      const acc = num('accuracy');
      if (acc !== undefined) metrics.accuracy = acc;

      const rawParams = num('params');
      const params = rawParams && rawParams > 0 ? round(rawParams / 1e9, 4) : undefined;
      const linkMatch = chunk.match(/card:\s*"(https?:\/\/[^"]+)"/);

      rows.push({
        model,
        score: overall,
        open: true,
        ...(params ? { params } : {}),
        ...(linkMatch ? { link: linkMatch[1] } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 20, 'BananaMind Base Bench 1.1');
  },
};

export default board;
