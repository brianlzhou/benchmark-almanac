import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function mapEmoModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^Qwen3-VL-8B$/i.test(s)) return { model: 'Qwen3-VL-8B-Instruct' };
  if (/^Qwen3-VL-32B$/i.test(s)) return { model: 'Qwen3-VL-32B-Instruct' };
  if (/^Qwen3-VL-32B-Thinking$/i.test(s)) return { model: 'Qwen3-VL-32B-Thinking' };
  if (/^Qwen3-Omni-30B$/i.test(s)) return { model: 'Qwen3-Omni-30B-A3B' };
  if (/^Qwen3\.5-122B$/i.test(s)) return { model: 'Qwen3.5-122B-A10B' };
  if (/^GLM-4\.5V-106B$/i.test(s)) return { model: 'GLM-4.5V' };
  if (/^GLM-4\.6V-106B$/i.test(s)) return { model: 'GLM-4.6V' };
  if (/^Doubao-seed-2-0-lite$/i.test(s)) return { model: 'Doubao-Seed-2.0-Lite (snapshot unspecified)' };
  if (/^Gemini-3\.0-Pro$/i.test(s)) return { model: 'Gemini 3 Pro' };
  if (/^Gemini-3\.0-Flash$/i.test(s)) return { model: 'Gemini 3 Flash' };
  if (/^Gemini-3\.0-Flash-Thinking$/i.test(s)) return { model: 'Gemini 3 Flash', setting: 'thinking' };
  if (/^Gemini-2\.5-Flash-Thinking$/i.test(s)) return { model: guardSnapshot('Gemini-2.5-Flash'), setting: 'thinking' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'emotrans',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.23348',
  feed: 'https://arxiv.org/html/2604.23348',
  terms: 'Tables 1, 2, and 4 from the EmoTrans paper (arXiv:2604.23348, CC BY 4.0).',
  headline: 'Mean classification accuracy (%) across Emotion Change Detection (ECD), Emotion State Identification (ESI), and Next Emotion Prediction (NEP).',
  parts: {
    ecd: 'Emotion Change Detection (ECD)',
    esi: 'Emotion State Identification (ESI)',
    nep: 'Next Emotion Prediction (NEP)',
  },
  stats: {
    etrLlmScore: { name: 'ETR LLM-Score', unit: '%', better: 'higher' },
    etrBertScore: { name: 'ETR BERTScore', unit: '%', better: 'higher' },
    etrRougeL: { name: 'ETR ROUGE-L', unit: '%', better: 'higher' },
    etrBleu4: { name: 'ETR BLEU-4', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.23348');
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Performance comparison of different methods on EmoTrans/i.test(x.caption));
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /standard and thinking models/i.test(x.caption));
    const t4 = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Effect of thinking variants/i.test(x.caption));
    if (!t1) throw new Error('EmoTrans Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /MLLMs$/i.test(name) || isRefRow(name)) continue;
      const ecd = firstNum(r[4]);
      const esi = firstNum(r[5]);
      const bert = firstNum(r[6]);
      const rouge = firstNum(r[7]);
      const bleu = firstNum(r[8]);
      const llm = firstNum(r[9]);
      const nep = firstNum(r[10]);
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      const { model, setting } = mapEmoModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: avg,
        metrics: {
          ...(ecd !== undefined ? { ecd } : {}),
          ...(esi !== undefined ? { esi } : {}),
          ...(nep !== undefined ? { nep } : {}),
          ...(llm !== undefined ? { etrLlmScore: llm } : {}),
          ...(bert !== undefined ? { etrBertScore: bert } : {}),
          ...(rouge !== undefined ? { etrRougeL: rouge } : {}),
          ...(bleu !== undefined ? { etrBleu4: bleu } : {}),
        },
      });
    }

    if (t2 && t4) {
      const t4Map = new Map<string, string[]>();
      for (const r of t4.rows.slice(1)) {
        const k = (r[0] ?? '').trim().toLowerCase();
        if (k) t4Map.set(k, r);
      }
      for (const r of t2.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        if (!/thinking$/i.test(name)) continue;
        const avg = firstNum(r[1]);
        if (avg === undefined) continue;
        const { model, setting } = mapEmoModel(name);
        const k4 = name.toLowerCase().replace('3.0-flash', '3-flash');
        const r4 = t4Map.get(k4) ?? t4Map.get(name.toLowerCase());
        const ecd = firstNum(r4?.[1]);
        const esi = firstNum(r4?.[2]);
        const etr = firstNum(r4?.[3]);
        const nep = firstNum(r4?.[4]);
        rows.push({
          model,
          ...(setting ? { setting } : {}),
          score: avg,
          metrics: {
            ...(ecd !== undefined ? { ecd } : {}),
            ...(esi !== undefined ? { esi } : {}),
            ...(nep !== undefined ? { nep } : {}),
            ...(etr !== undefined ? { etrLlmScore: etr } : {}),
          },
        });
      }
    }

    return rows;
  },
};

export default board;
