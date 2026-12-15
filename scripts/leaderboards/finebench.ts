import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.19846';

function mapFullModel(name: string, size: string): string {
  const n = name.trim();
  const sz = size.trim();
  const combo = sz && sz !== '-' ? `${n} ${sz}` : n;
  if (/^InternVL-2\.5\s+(\d+B)$/i.test(combo)) return `InternVL2.5-${combo.match(/(\d+B)/i)![1]}`;
  if (/^Qwen2\.5-VL\s+(\d+B)$/i.test(combo)) return `Qwen2.5-VL-${combo.match(/(\d+B)/i)![1]}-Instruct`;
  if (/^LLaVA-OV\s+7B$/i.test(combo)) return 'LLaVA-OneVision-7B';
  if (/^MiniCPM-2\.6\b/i.test(combo)) return 'MiniCPM-V 2.6';
  if (/^SmolVLM\s+2B$/i.test(combo)) return 'SmolVLM-2B';
  if (/^mPlugOwl-(\d)\s+(\d+B)$/i.test(combo)) {
    const m = combo.match(/^mPlugOwl-(\d)\s+(\d+B)$/i)!;
    return `mPLUG-Owl${m[1]}-${m[2]}`;
  }
  return combo;
}

function mapT4Model(raw: string): string {
  const m = raw.trim().match(/^(.+?)\s*\((\d+B)\)$/i);
  return m ? mapFullModel(m[1], m[2]) : raw.trim();
}

const board: Leaderboard = {
  benchmark: 'finebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 full-dataset average accuracy (%) across all 199,420 FineBench video QA questions covering human movement, multi-person interaction, and object manipulation, paired with Table 4 FineAgent evaluations.',
  aliases: {
    'mPLUG-Owl2-7B': 'mplug-owl2-llama2-7b',
  },
  harnesses: 'system',
  parts: {
    movement: { name: 'Person Movement', unit: '%', better: 'higher' },
    interaction: { name: 'Person Interaction', unit: '%', better: 'higher' },
    manipulation: { name: 'Object Manipulation', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    if (!t3) throw new Error('finebench: Table 3 not found');
    const t4 = tables.find((t) => /^Table\s*4\b/i.test(t.caption.trim()));

    const out: LeaderboardRow[] = [];
    let inFull = false;
    for (const r of t3.rows.slice(1)) {
      const c0 = (r[0] ?? '').trim();
      if (/^Full\s+Dataset\s+Evaluation$/i.test(c0)) {
        inFull = true;
        continue;
      }
      if (!inFull || !c0 || isRefRow(c0)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;

      const model = mapFullModel(c0, r[1] ?? '');
      const metrics: Record<string, number> = {};
      const mv = firstNum(r[2]);
      const it = firstNum(r[3]);
      const mn = firstNum(r[4]);
      if (mv !== undefined) metrics.movement = mv;
      if (it !== undefined) metrics.interaction = it;
      if (mn !== undefined) metrics.manipulation = mn;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    if (t4) {
      let curModel = '';
      for (const r of t4.rows.slice(1)) {
        const c0 = (r[0] ?? '').trim();
        if (!c0) continue;
        if (/^\+\s*FineAgent$/i.test(c0)) {
          const score = firstNum(r[4]);
          if (!curModel || score === undefined) continue;
          const metrics: Record<string, number> = {};
          const mv = firstNum(r[1]);
          const it = firstNum(r[2]);
          const mn = firstNum(r[3]);
          if (mv !== undefined) metrics.movement = mv;
          if (it !== undefined) metrics.interaction = it;
          if (mn !== undefined) metrics.manipulation = mn;
          out.push({
            model: curModel,
            harness: 'FineAgent',
            score,
            ...(Object.keys(metrics).length ? { metrics } : {}),
          });
        } else {
          curModel = mapT4Model(c0);
        }
      }
    }

    return out;
  },
};

export default board;
