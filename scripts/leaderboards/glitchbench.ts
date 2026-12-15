// GlitchBench evaluates large multimodal models on detecting and explaining unusual video game glitches.
// The Hugging Face Space is sleeping without its pickle file, so this reads the official project page table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardW4Snapshot, stripMarkup, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://glitchbench.github.io/';
const FEED = 'https://glitchbench.github.io/';

const board: Leaderboard = {
  benchmark: 'glitchbench',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'Public project webpage published by the GlitchBench authors with no robots.txt restrictions.',
  parts: {
    q1: { name: 'Q1 (What is unusual?)', group: 'Prompt' },
    q2: { name: 'Q2 (What is wrong?)', group: 'Prompt' },
    q3: { name: 'Q3 (Describe in detail)', group: 'Prompt' },
  },
  stats: {
    maxAgreement: { name: 'Maximum agreement', unit: '%', better: 'higher', note: 'Best judge agreement across all three prompt phrasings.' },
  },
  aliases: {
    'LLaVA-1.5 7B': 'llava-v1-5-7b',
    'InstructBLIP 13B': 'instructblip-vicuna-13b',
    'Qwen-VL 10B': 'qwen-vl-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tableMatch = html.match(/<table[\s\S]*?<\/table>/i);
    if (!tableMatch) throw new Error('GlitchBench: results table not found');
    const tbl = tableMatch[0];

    const thead = tbl.match(/<thead>([\s\S]*?)<\/thead>/i)?.[1] ?? '';
    const models = [...thead.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)]
      .map((m) => stripMarkup(m[1]).replace(/\s*\[\d+\]\s*$/g, '').trim())
      .slice(1);
    if (models.length < 5) throw new Error('GlitchBench: expected model headers missing');

    const tbody = tbl.match(/<tbody>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
    const trs = [...tbody.matchAll(/<tr[\s\S]*?<\/tr>/gi)];
    const byLabel = new Map<string, number[]>();
    for (const tr of trs) {
      const cells = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripMarkup(m[1]));
      if (cells.length !== models.length + 1) continue;
      byLabel.set(cells[0], cells.slice(1).map(Number));
    }

    const findRow = (prefix: string) => {
      for (const [k, v] of byLabel) if (k.startsWith(prefix)) return v;
      return undefined;
    };
    const avg = findRow('Average');
    const q1 = findRow('Q1.');
    const q2 = findRow('Q2.');
    const q3 = findRow('Q3.');
    const maxAgr = findRow('Maximum Agreement');
    if (!avg) throw new Error('GlitchBench: Average row missing');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const score = avg[i];
      if (!models[i] || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      if (q1 && Number.isFinite(q1[i])) metrics.q1 = q1[i];
      if (q2 && Number.isFinite(q2[i])) metrics.q2 = q2[i];
      if (q3 && Number.isFinite(q3[i])) metrics.q3 = q3[i];
      if (maxAgr && Number.isFinite(maxAgr[i])) metrics.maxAgreement = maxAgr[i];
      rows.push({
        model: guardW4Snapshot(models[i]),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 8, 'GlitchBench');
  },
};

export default board;
