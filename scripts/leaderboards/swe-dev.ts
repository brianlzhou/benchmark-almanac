import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.16975';

const r2 = (v: number) => Math.round(v * 100) / 100;
const norm = (s: string) => s.toLowerCase().replace(/^[^/]+\//, '').replace(/\s*\([^)]*\)\s*/g, '').replace(/[^a-z0-9]+/g, '');

const board: Leaderboard = {
  benchmark: 'swe-dev',
  url: 'https://arxiv.org/abs/2505.16975',
  feed: FEED,
  static: 'paper',
  harnesses: 'system',
  terms: 'Evaluation tables published in the SWE-Dev paper on arXiv (2505.16975).',
  headline: 'Overall Pass@1 across all 500 SWE-Dev test tasks (mean of the 250 Easy and 250 Hard splits), covering direct LLM evaluations from Table 7 and OpenHands tool-augmented agent runs from Table 10.',
  aliases: {
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Deepseek-R1-distill-Qwen2.5-7B': 'deepseek-r1-distill-qwen-7b',
    'Deepseek-R1-distill-Qwen2.5-32B': 'deepseek-r1-distill-qwen-32b',
    'Deepseek-R1-671B': 'deepseek-r1',
  },
  parts: {
    easy: 'Easy (250 tasks)',
    hard: 'Hard (250 tasks)',
  },
  stats: {
    pass3Easy: { name: 'Easy Pass@3', unit: '%', better: 'higher', note: 'Pass@3 on the 250 Easy test tasks.' },
    pass3Hard: { name: 'Hard Pass@3', unit: '%', better: 'higher', note: 'Pass@3 on the 250 Hard test tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);

    const tMain = ts.find(
      (t) =>
        t.length >= 25 &&
        t[0]?.some((c) => /SWE-Dev pass@1/i.test(c.text)) &&
        t[0]?.some((c) => /SWE-Dev pass@3/i.test(c.text)),
    );
    const tInfo = ts.find(
      (t) => t.length >= 20 && t[0]?.[0]?.text === 'Model' && t[0]?.[1]?.text === 'Size' && t[0]?.[3]?.text === 'Open',
    );
    const tAgents = ts.find(
      (t) =>
        t.length >= 7 &&
        t[0]?.some((c) => /Model Name/i.test(c.text)) &&
        t.some((r) => /Claude-4\.1-Opus-Thinking/i.test(r[1]?.text ?? '')),
    );

    if (!tMain) throw new Error('SWE-Dev main table not found');

    const meta = new Map<string, { open?: boolean; params?: number }>();
    if (tInfo) {
      for (let i = 1; i < tInfo.length; i++) {
        const r = tInfo[i];
        if (r.length < 4) continue;
        const key = norm(r[0].text);
        const size = r[1].text.trim();
        const openCell = r[3].text.trim();
        const info: { open?: boolean; params?: number } = {};
        if (openCell === '✓') info.open = true;
        else if (openCell === '×') info.open = false;
        const pm = size.match(/^(\d+(?:\.\d+)?)([BM])$/i);
        if (pm) {
          const val = Number(pm[1]);
          info.params = pm[2].toUpperCase() === 'B' ? val : Math.round((val / 1000) * 1000) / 1000;
        }
        meta.set(key, info);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < tMain.length; i++) {
      const r = tMain[i];
      const easyIdx = r.findIndex((c) => /%/.test(c.text));
      if (easyIdx < 1 || easyIdx + 3 >= r.length) continue;

      const model = r[easyIdx - 1].text.trim();
      const easy = num(r[easyIdx].text);
      const hard = num(r[easyIdx + 1].text);
      const p3Easy = num(r[easyIdx + 2].text);
      const p3Hard = num(r[easyIdx + 3].text);
      if (!model || easy === undefined || hard === undefined) continue;

      const score = r2((easy + hard) / 2);
      const metrics: Record<string, number> = { easy, hard };
      if (p3Easy !== undefined) metrics.pass3Easy = p3Easy;
      if (p3Hard !== undefined) metrics.pass3Hard = p3Hard;

      const row: LeaderboardRow = { model, score, metrics };
      const mInfo = meta.get(norm(model));
      if (mInfo?.open !== undefined) row.open = mInfo.open;
      if (mInfo?.params) row.params = mInfo.params;
      rows.push(row);
    }

    if (tAgents) {
      for (let i = 1; i < tAgents.length; i++) {
        const r = tAgents[i];
        if (r.length < 4) continue;
        const model = r[1].text.trim();
        const easy = num(r[2].text);
        const hard = num(r[3].text);
        if (!model || easy === undefined || hard === undefined) continue;
        rows.push({
          model,
          harness: 'OpenHands',
          score: r2((easy + hard) / 2),
          metrics: { easy, hard },
        });
      }
    }

    return rows;
  },
};

export default board;
