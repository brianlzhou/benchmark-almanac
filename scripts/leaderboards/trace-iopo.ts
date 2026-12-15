import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1079.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2411.06208';

export default {
  benchmark: 'trace-iopo',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Trace (IOPO) (ACL 2025, 2025.acl-long.1079, Table 7), licensed under CC BY 4.0.',
  parts: {
    if_s: { name: 'Single-Constraint (IF-S)', group: 'Constraint Type', unit: '%', better: 'higher' },
    if_m: { name: 'Multi-Constraint (IF-M)', group: 'Constraint Type', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean of Single-Constraint (IF-S) and Multi-Constraint (IF-M) instruction-following accuracy (%) on the 1,000-task TRACE evaluation set from Table 7 of the IOPO paper (ACL 2025). Higher is better. Exact Instruct backbones follow Section 6.1 footnotes 2 and 3 (Qwen2-7B-Instruct and Llama-3.1-8B-Instruct), preference-tuned variants stay separate from base backbones, and undated DeepSeek-R1 and Claude 3.5 Sonnet snapshots are guarded.',
  aliases: {
    'Qwen2-7B-Instruct': 'qwen2-7b-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'OpenAI o1': 'o1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Figure 7:\s*IOPO Data Construction/i, /Table 7:/i, 4500);

    let family: 'Qwen2-7B' | 'Llama-3.1-8B' | 'Mainstream' = 'Qwen2-7B';
    let seenInstructCount = 0;
    const rows: LeaderboardRow[] = [];

    const rowRe =
      /(Instruct|SFT|PPO|ORPO|SimPO|DPO|IOPO \(Ours\)(?:Improv\.)?|OpenAI o1|DeepSeek-R1 \(671B\)|Claude-3\.5-Sonnet)\s+(\d+\.\d+)(?:↑\d+\.\d+)?\s+(\d+\.\d+)(?:↑\d+\.\d+)?\s+\d+\.\d+/;

    for (const line of sec.split(/\r?\n/)) {
      if (/\bQwen2-7B\b/.test(line)) family = 'Qwen2-7B';
      else if (/\bLlama3\.1-8B\b/.test(line)) family = 'Llama-3.1-8B';
      else if (/OpenAI o1|Mainstream|DeepSeek-R1|Claude-3\.5-Sonnet/.test(line)) family = 'Mainstream';

      const m = line.match(rowRe);
      if (!m) continue;
      const tag = m[1];
      const ifS = Number(m[2]);
      const ifM = Number(m[3]);

      let model: string;
      if (family === 'Mainstream' || /^(?:OpenAI o1|DeepSeek-R1|Claude-3\.5-Sonnet)/.test(tag)) {
        if (/^DeepSeek-R1/i.test(tag)) model = guardSnapshot('DeepSeek-R1');
        else if (/^Claude-3\.5-Sonnet/i.test(tag)) model = guardSnapshot('Claude-3.5-Sonnet');
        else model = 'OpenAI o1';
      } else {
        if (tag === 'Instruct') {
          seenInstructCount++;
          family = seenInstructCount === 1 ? 'Qwen2-7B' : 'Llama-3.1-8B';
          model = `${family}-Instruct`;
        } else {
          const cleanMethod = tag.startsWith('IOPO') ? 'IOPO' : tag;
          model = `${family}-${cleanMethod}`;
        }
      }

      rows.push({
        model,
        score: round((ifS + ifM) / 2, 2),
        metrics: {
          if_s: ifS,
          if_m: ifM,
        },
      });
    }
    if (rows.length !== 17) throw new Error(`trace-iopo: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
