import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.00490';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'GPT-5-mini': 'gpt-5-mini',
  'Grok-4': 'grok-4',
  'Qwen3-VL-30B-A3B(thinking)': 'qwen3-vl-30b-a3b-thinking',
  'Qwen3-VL-8B(thinking)': 'qwen3-vl-8b-thinking',
  'InternVL3.5-38B': 'internvl3-5-38b',
  'InternVL3.5-14B': 'internvl3-5-14b',
  'InternVL3.5-8B': 'internvl3-5-8b',
  'InternVL3.5-4B': 'internvl3-5-4b',
  'LLaVA-OneVision-72B': 'llava-onevision-72b',
  'LLaVA-OneVision-7B': 'llava-onevision-7b',
  'mPLUG-Owl3-7B': 'mplug-owl3-7b',
  'LLaVA-NeXT-72B': 'llava-next-72b',
  'VideoLLaMA3-7B': 'videollama3-7b',
  'LLaVA-Video-7B': 'llava-video-7b-qwen2',
};

function parseSplitNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const fixed = raw.replace(/(\d)\s+(\d)/g, '$1$2').replace(/(\d)\s*\.\s*(\d)/g, '$1.$2');
  return firstNum(fixed);
}

export default {
  benchmark: 'lifeeval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from LifeEval (arXiv:2603.00490, Table 3), available under the arXiv perpetual non-exclusive license.',
  headline:
    'Plain mean of Multiple-Choice Questions (MCQ) Overall accuracy and Open-Ended Questions (OEQ) Overall accuracy from Table 3.',
  parts: {
    mcq_overall: { name: 'MCQ Overall', group: 'Format' },
    oeq_overall: { name: 'OEQ Overall', group: 'Format' },
    mcq_sep: { name: 'MCQ SEP', group: 'MCQ Dimension' },
    mcq_dtr: { name: 'MCQ DTR', group: 'MCQ Dimension' },
    mcq_ckr: { name: 'MCQ CKR', group: 'MCQ Dimension' },
    mcq_gp: { name: 'MCQ GP', group: 'MCQ Dimension' },
    mcq_sfa: { name: 'MCQ SFA', group: 'MCQ Dimension' },
    mcq_mic: { name: 'MCQ MIC', group: 'MCQ Dimension' },
    oeq_sep: { name: 'OEQ SEP', group: 'OEQ Dimension' },
    oeq_dtr: { name: 'OEQ DTR', group: 'OEQ Dimension' },
    oeq_ckr: { name: 'OEQ CKR', group: 'OEQ Dimension' },
    oeq_gp: { name: 'OEQ GP', group: 'OEQ Dimension' },
    oeq_sfa: { name: 'OEQ SFA', group: 'OEQ Dimension' },
    oeq_mic: { name: 'OEQ MIC', group: 'OEQ Dimension' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3\s*:/i.test(t.caption) &&
        t.rows.some((r) => /InternVL3\.5-38B/i.test(r[0] ?? '')),
    );
    if (!tbl) throw new Error('lifeeval: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source MLLMs') { open = true; continue; }
      if (groupLabel === 'Open-Source Video-Specialized LMs') { open = true; continue; }
      if (groupLabel === 'Proprietary MLLMs') { open = false; continue; }
      const raw = (r[0] ?? '').replace(/\s*\[\d+\]\s*/g, '').trim();
      if (
        !raw ||
        isRefRow(raw) ||
        /^(Proprietary MLLMs|Open-Source MLLMs|Open-Source Video-Specialized LMs)$/i.test(raw)
      ) {
        continue;
      }
      const nums = r.slice(1).map(parseSplitNum).filter((n): n is number => n !== undefined);
      if (nums.length < 14) continue;
      const [
        mSep,
        mDtr,
        mCkr,
        mGp,
        mSfa,
        mMic,
        mAll,
        oSep,
        oDtr,
        oCkr,
        oGp,
        oSfa,
        oMic,
        oAll,
      ] = nums;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      rows.push({
        model,
        ...(open !== undefined ? { open } : {}),
        score: round((mAll + oAll) / 2, 2),
        metrics: {
          mcq_overall: mAll,
          oeq_overall: oAll,
          mcq_sep: mSep,
          mcq_dtr: mDtr,
          mcq_ckr: mCkr,
          mcq_gp: mGp,
          mcq_sfa: mSfa,
          mcq_mic: mMic,
          oeq_sep: oSep,
          oeq_dtr: oDtr,
          oeq_ckr: oCkr,
          oeq_gp: oGp,
          oeq_sfa: oSfa,
          oeq_mic: oMic,
        },
      });
    }
    if (rows.length !== 26) throw new Error(`lifeeval: expected 26 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
