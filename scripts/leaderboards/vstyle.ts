import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.09716';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Baichuan-Audio$/i.test(s)) return 'Baichuan-Audio-Instruct';
  if (/^Step-Audio$/i.test(s)) return 'Step-Audio-Chat';
  if (/^Qwen2\.5-Omni$/i.test(s)) return 'Qwen2.5-Omni (size unspecified)';
  if (/^Kimi-Audio$/i.test(s)) return 'Kimi-Audio-7B-Instruct';
  if (/^GPT-4o-Mini$/i.test(s)) return 'gpt-4o-mini-audio-preview-2024-12-17';
  if (/^GPT-4o$/i.test(s)) return 'gpt-4o-audio-preview-2025-06-03';
  return s;
}

export default {
  benchmark: 'vstyle',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VStyle (arXiv:${ARXIV}, Table 1), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    enOverall: { name: 'English Overall', group: 'Languages', unit: 'score', better: 'higher' },
    zhOverall: { name: 'Chinese Overall', group: 'Languages', unit: 'score', better: 'higher' },
    acoustic: { name: 'Acoustic Attributes', group: 'Dimensions', unit: 'score', better: 'higher' },
    instruction: { name: 'Instruction Following', group: 'Dimensions', unit: 'score', better: 'higher' },
    rolePlay: { name: 'Role-Play', group: 'Dimensions', unit: 'score', better: 'higher' },
    empathy: { name: 'Empathy', group: 'Dimensions', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean bilingual overall score (1 to 5 scale, averaged across English and Chinese) for spoken language model style control from Table 1 of VStyle (arXiv:2509.09716), with English/Chinese overall scores and four dimension means in parts. Sec. 3.1 specifies gpt-4o-audio-preview-2025-06-03 and gpt-4o-mini-audio-preview-2024-12-17 (kept uncataloged so they do not credit text GPT-4o models), and size-unspecified Qwen2.5-Omni is guarded.',
  aliases: {
    'Baichuan-Audio-Instruct': 'baichuan-audio-instruct',
    'Step-Audio-Chat': 'step-audio-chat',
    'Kimi-Audio-7B-Instruct': 'kimi-audio-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && /VStyle/i.test(tbl.caption),
    );
    if (!t) throw new Error('vstyle: Table 1 not found');

    const byModel = new Map<string, { en?: number[]; zh?: number[] }>();
    for (const r of t.rows.slice(2)) {
      if (r.length < 19) continue;
      const raw = cleanLtxCell(r[0]);
      const lang = cleanLtxCell(r[1]).toLowerCase();
      const nums = r.slice(2, 19).map(firstNum);
      if (!raw || (lang !== 'en' && lang !== 'zh') || nums.some((x) => x === undefined)) continue;
      const rec = byModel.get(raw) ?? {};
      if (lang === 'en') rec.en = nums as number[];
      else rec.zh = nums as number[];
      byModel.set(raw, rec);
    }

    const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const rows: LeaderboardRow[] = [];
    for (const [raw, rec] of byModel) {
      if (!rec.en || !rec.zh) throw new Error(`vstyle: incomplete en/zh pair for ${raw}`);
      const en = rec.en;
      const zh = rec.zh;
      rows.push({
        model: mapModel(raw),
        score: round((en[0] + zh[0]) / 2, 2),
        metrics: {
          enOverall: en[0],
          zhOverall: zh[0],
          acoustic: round(avg([...en.slice(1, 8), ...zh.slice(1, 8)]), 2),
          instruction: round(avg([...en.slice(8, 11), ...zh.slice(8, 11)]), 2),
          rolePlay: round(avg([...en.slice(11, 13), ...zh.slice(11, 13)]), 2),
          empathy: round(avg([...en.slice(13, 17), ...zh.slice(13, 17)]), 2),
        },
      });
    }
    if (rows.length !== 7) throw new Error(`vstyle: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
