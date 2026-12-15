import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2411.03314';

const NORMALIZE: Record<string, string> = {
  'Qwen2VL-2B': 'Qwen2-VL-2B',
  'Qwen2VL-7B': 'Qwen2-VL-7B',
  'Qwen2VL-72B': 'Qwen2-VL-72B',
  'MiniCPM2.6': 'MiniCPM-V-2.6',
  'GPT-4o-05-13': 'gpt-4o-2024-05-13',
  'LLaMA3.2-11B': 'Llama-3.2-11B-Vision',
  'LLaMA3.2-90B': 'Llama-3.2-90B-Vision',
};

function check(ok: unknown, msg = 'MME-Finance paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `MME-Finance unexpected percent: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'mme-finance',
  static: 'paper',
  url: `${feed}#S4.T2`,
  feed,
  terms: PAPER_TERMS,
  aliases: {
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'Llama-3.2-11B-Vision': 'llama-3-2-11b',
    'Llama-3.2-90B-Vision': 'llama-3-2-90b',
  },
  headline: 'Overall score on the English MME-Finance split (1,171 image-question-answer pairs across 11 tasks, GPT-4o judged, Table 2). Chinese split overall scores (Table 7, 14 open-source models) are attached as a part.',
  parts: {
    ic: { name: 'Image captioning', unit: '%', group: 'Perception' },
    ocr: { name: 'OCR', unit: '%', group: 'Perception' },
    er: { name: 'Entity recognition', unit: '%', group: 'Perception' },
    sa: { name: 'Spatial awareness', unit: '%', group: 'Perception' },
    anc: { name: 'Accurate numerical calculation', unit: '%', group: 'Reasoning' },
    enc: { name: 'Estimated numerical calculation', unit: '%', group: 'Reasoning' },
    rw: { name: 'Risk warning', unit: '%', group: 'Cognition' },
    ia: { name: 'Investment advice', unit: '%', group: 'Cognition' },
    re: { name: 'Reason explanation', unit: '%', group: 'Cognition' },
    fqa: { name: 'Financial QA', unit: '%', group: 'Cognition' },
    chineseOverall: { name: 'Chinese split overall', unit: '%', group: 'Language', note: 'Reported for 14 open-source models in Appendix Table 7.' },
  },
  stats: {
    na: { name: 'Not Applicable handling', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('MME-Finance') && html.includes('1,171'));
    const f2 = /<figure\b[^>]*\bid="S4\.T2"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    const f7 = /<figure\b[^>]*\bid="A1\.T7"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(f2 && f7, 'MME-Finance Table 2 or Table 7 missing');
    const t2 = grid(flatPaperTables(f2[1])[0]);
    const t7 = grid(flatPaperTables(f7[1])[0]);
    check(t2.length === 23 && t2[0].length === 13, `MME-Finance Table 2 shape ${t2.length}x${t2[0]?.length}`);
    check(t2[1].join('|') === 'Model|Overall|IC|OCR|ER|SA|ANC|ENC|RW|IA|RE|FQA|NA');
    check(t2[2][0] === 'Open source MLLMs' && t2[19][0] === 'Proprietary MLLMs');
    check(t7.length === 17 && t7[0].length === 13, `MME-Finance Table 7 shape ${t7.length}x${t7[0]?.length}`);

    const zh = new Map<string, number>();
    for (let i = 3; i < t7.length; i++) {
      const raw = t7[i][0].trim();
      zh.set(NORMALIZE[raw] ?? raw, pct(t7[i][1]));
    }
    check(zh.size === 14);

    const rows: LeaderboardRow[] = [];
    for (let i = 3; i < t2.length; i++) {
      if (i === 19) continue;
      const raw = t2[i][0].trim();
      const model = NORMALIZE[raw] ?? raw;
      const open = i < 19;
      const [score, ic, ocr, er, sa, anc, enc, rw, ia, re, fqa, na] = t2[i].slice(1).map(pct);
      const chineseOverall = zh.get(model);
      rows.push({
        model,
        open,
        score,
        metrics: {
          ic,
          ocr,
          er,
          sa,
          anc,
          enc,
          rw,
          ia,
          re,
          fqa,
          na,
          ...(chineseOverall !== undefined ? { chineseOverall } : {}),
        },
      });
    }
    return checked(rows, 19);
  },
};

export default board;
