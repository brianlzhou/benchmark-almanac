import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.21625';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'Gemini 3.1 Pro': 'gemini-3-1-pro',
  'Video-LLaVA-7B': 'video-llava-7b',
  'InternVL3-14B': 'internvl3-14b',
  'InternVL3-38B': 'internvl3-38b',
  'InternVL3-78B': 'internvl3-78b',
  'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
  'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
  'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
  'Qwen3-VL-4B-Think': 'qwen3-vl-4b-thinking',
  'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-8B-Think': 'qwen3-vl-8b-thinking',
  'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
  'Qwen3-VL-32B-Think': 'qwen3-vl-32b-thinking',
  'LlaVA-OneVision-7B': 'llava-onevision-7b',
  'LlaVA-OneVision-72B': 'llava-onevision-72b',
  'LLaVA-Video-7B': 'llava-video-7b-qwen2',
  'LLaVA-Video-72B': 'llava-video-72b-qwen2',
};

export default {
  benchmark: 'flat-pack-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Flat-Pack Bench (arXiv:2605.21625, Tables 2 and S6), licensed under CC BY 4.0.',
  parts: {
    tord: { name: 'Temporal Ordering (TOrd)', group: 'Tasks', unit: '%', better: 'higher' },
    tloc: { name: 'Temporal Localization (TLoc)', group: 'Tasks', unit: '%', better: 'higher' },
    track: { name: 'Part Tracking (Track)', group: 'Tasks', unit: '%', better: 'higher' },
    mate: { name: 'Part Mating (Mate)', group: 'Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Micro average accuracy (%) across all four furniture-assembly video reasoning tasks (TOrd, TLoc, Track, Mate) from Table 2 of Flat-Pack Bench (arXiv:2605.21625). Higher is better. Human and Chance baselines are excluded. Qwen3-VL-4B/8B/32B Instruct rows are paired directly against explicit -Think rows, while bare Qwen3-VL-30B-A3B, Qwen3-VL-235B-A22B, and undated Gemini 2.5 checkpoints remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Results on Flat-Pack Bench/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5'),
    );
    if (!tbl) throw new Error('flat-pack-bench: Table 2 not found');

    // S6 has multiple configurations per model. Table 2 gives the best setting, not their mean.
    const details = parseAllHtmlTables(html).find(t =>
      t.rows[0]?.join('|') === 'Model|Prompt Type|Video Type|Micro Avg.|95% CI|TOrd|TLoc|Track|Mate');
    if (!details) throw new Error('flat-pack-bench: Table S6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Model|Human|Chance|Random|Frequency|Proprietary|Open Models)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 5) continue;
      const [microAvg, tord, tloc, track, mate] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      const detailName = raw === 'LLaVA-NeXT-Vid-7B' ? 'LLaVA-Next-Vid-7B' :
        raw === 'LLaVA-NeXT-Vid-34B' ? 'LLaVA-Next-Vid-34B' : raw;
      const matches = details.rows.slice(1).filter(d =>
        d[0] === detailName && firstNum(d[3]) === microAvg);
      // Gemini 3.1 Pro has a single setting in S6. Its Mate subscore differs by 0.01
      // between tables, but both give precisely the same micro average.
      const ci = matches.length === 1 && matches[0][4]?.match(/^\[(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\]$/);
      rows.push({
        model,
        score: microAvg,
        ...(ci ? { low: Number(ci[1]), high: Number(ci[2]) } : {}),
        metrics: { tord, tloc, track, mate },
      });
    }
    if (rows.length < 24) throw new Error(`flat-pack-bench: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
