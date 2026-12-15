// MMRefine: multimodal error detection and reasoning refinement benchmark (NAVER AI).
// Reads the static HTML leaderboard table on mmrefine.github.io ranked by RefScore.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://mmrefine.github.io/#leaderboard';
const FEED = 'https://mmrefine.github.io/';

const board: Leaderboard = {
  benchmark: 'mmrefine',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by NAVER AI under Apache-2.0 alongside the MMRefine repository.',
  aliases: {
    'Llama-3.2-Vision-90B': 'llama-3-2-90b',
    'Llama-3.2-Vision-11B': 'llama-3-2-11b',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  stats: {
    rf: { name: 'Refinement Failure', unit: '%', better: 'lower' },
    ed: { name: 'Error Detection', unit: '%', better: 'higher' },
    ec: { name: 'Error Correction', unit: '%', better: 'higher' },
    rs: { name: 'Refinement Success', unit: '%', better: 'higher' },
    fd: { name: 'False Error Detection', unit: '%', better: 'lower' },
    vs: { name: 'Verification Success', unit: '%', better: 'higher' },
    mRecall: { name: 'mRecall', unit: '%', better: 'higher', note: 'Balanced recall across error and verification scenarios.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const table = tables(html).find((t) => t[0]?.some((c) => /refscore/i.test(c.text)));
    if (!table) throw new Error('MMRefine leaderboard table missing');
    const head = table[0].map((c) => c.text.toLowerCase());
    const col = (re: RegExp) => head.findIndex((h) => re.test(h));
    const mCol = col(/^model$/);
    const sCol = col(/refscore/);
    const rfCol = col(/refinement failure/);
    const edCol = col(/error detection(?!.*\bfd\b)/);
    const ecCol = col(/error correction/);
    const rsCol = col(/refinement success/);
    const fdCol = col(/false error/);
    const vsCol = col(/verification success/);
    const mrCol = col(/mrecall/);
    if (mCol < 0 || sCol < 0) throw new Error('MMRefine Model or RefScore column missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[mCol]?.text.trim();
      const score = num(r[sCol]?.text);
      if (!rawModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const add = (k: string, idx: number) => {
        if (idx < 0) return;
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      };
      add('rf', rfCol);
      add('ed', edCol);
      add('ec', ecCol);
      add('rs', rsCol);
      add('fd', fdCol);
      add('vs', vsCol);
      add('mRecall', mrCol);
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'MMRefine');
  },
};

export default board;
