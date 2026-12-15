// M3KE (Tianjin University NLP Lab and Huawei Noah's Ark Lab): Chinese multi-level multi-subject knowledge benchmark.
// Reads the UTF-16 LE encoded README.md from tjunlp-lab/M3KE and extracts both the zero-shot and five-shot
// accuracy leaderboards (scaled from 0..1 to 0..100%).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/tjunlp-lab/M3KE#evaluation-leaderboard-more-models-to-be-added';
const FEED = 'https://raw.githubusercontent.com/tjunlp-lab/M3KE/main/README.md';

function decodeReadme(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2));
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2));
  return new TextDecoder('utf-8').decode(bytes);
}

const pct = (s: string | undefined): number | undefined => {
  const v = num(s);
  return v === undefined ? undefined : round(v * 100, 2);
};

const board: Leaderboard = {
  benchmark: 'm3ke',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository README published by Tianjin University NLP Lab.',
  aliases: {
    'baichuan-7B': 'baichuan1-7b',
  },
  parts: {
    artsHumanities: { name: 'Arts and Humanities', group: 'Cluster', unit: '%', better: 'higher' },
    socialSciences: { name: 'Social Sciences', group: 'Cluster', unit: '%', better: 'higher' },
    naturalSciences: { name: 'Natural Sciences', group: 'Cluster', unit: '%', better: 'higher' },
    others: { name: 'Others', group: 'Cluster', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = decodeReadme(await fetchBytes(FEED));
    const lbTables = markdownTables(md).filter((t) => t[0]?.[0] === 'Models' && t[0]?.some((c) => /^Average$/i.test(c)));
    if (lbTables.length < 2) throw new Error(`M3KE expected 2 accuracy tables (0-shot and 5-shot), got ${lbTables.length}`);
    const settings = ['0-shot', '5-shot'] as const;
    const rows: LeaderboardRow[] = [];
    for (let ti = 0; ti < 2; ti++) {
      for (const r of lbTables[ti].slice(1)) {
        const model = r[0]?.trim();
        const avg = pct(r[5]);
        if (!model || avg === undefined) continue;
        const metrics: Record<string, number> = {};
        const ah = pct(r[1]);
        const ss = pct(r[2]);
        const ns = pct(r[3]);
        const ot = pct(r[4]);
        if (ah !== undefined) metrics.artsHumanities = ah;
        if (ss !== undefined) metrics.socialSciences = ss;
        if (ns !== undefined) metrics.naturalSciences = ns;
        if (ot !== undefined) metrics.others = ot;
        rows.push({
          model: guardSnapshot(model),
          score: avg,
          setting: settings[ti],
          metrics,
        });
      }
    }
    if (rows.length < 20) throw new Error(`M3KE expected >= 20 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
