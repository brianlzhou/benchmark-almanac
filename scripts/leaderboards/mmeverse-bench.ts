import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.16449';

const TOP_KEYS = ['mer23', 'mer24', 'meld', 'iemocap', 'mosi', 'mosei', 'sims', 'simsV2', 'ovMerdPlus', 'avg9'] as const;
const BOT_KEYS = ['caer', 'e3', 'dfew', 'mafw', 'mafwM', 'bold', 'meldS', 'mcEiuI', 'mcEiu'] as const;

const board: Leaderboard = {
  benchmark: 'mmeverse-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.16449)',
  headline: 'Average multimodal emotion recognition score (Avg-18, %) across all 18 test sets on MMEVerse-Bench (Table IV)',
  parts: {
    avg9: { name: 'MER-UniBench (Avg-9)', group: 'Summary', unit: '%', better: 'higher' },
    mer23: { name: 'MER23', group: 'MER-UniBench', unit: '%', better: 'higher' },
    mer24: { name: 'MER24', group: 'MER-UniBench', unit: '%', better: 'higher' },
    meld: { name: 'MELD', group: 'MER-UniBench', unit: '%', better: 'higher' },
    iemocap: { name: 'IEMOCAP', group: 'MER-UniBench', unit: '%', better: 'higher' },
    mosi: { name: 'MOSI', group: 'MER-UniBench', unit: '%', better: 'higher' },
    mosei: { name: 'MOSEI', group: 'MER-UniBench', unit: '%', better: 'higher' },
    sims: { name: 'SIMS', group: 'MER-UniBench', unit: '%', better: 'higher' },
    simsV2: { name: 'SIMS-v2', group: 'MER-UniBench', unit: '%', better: 'higher' },
    ovMerdPlus: { name: 'OV-MERD+', group: 'MER-UniBench', unit: '%', better: 'higher' },
    caer: { name: 'CAER', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    e3: { name: 'E3', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    dfew: { name: 'DFEW', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    mafw: { name: 'MAFW', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    mafwM: { name: 'MAFW-m', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    bold: { name: 'BOLD', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    meldS: { name: 'MELD-s', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    mcEiuI: { name: 'MC-EIU-i', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
    mcEiu: { name: 'MC-EIU', group: 'MMEVerse Extension', unit: '%', better: 'higher' },
  },
  aliases: {
    'Video-LLaMA': 'video-llama',
    'Video-LLaMA2': 'video-llama-2',
    'Video-LLaVA': 'video-llava-7b',
    'LLaMA3.2-90B-Vision': 'llama-3-2-90b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /TABLE IV\b/i.test(t.caption) && /MMEVerse-Bench/i.test(t.caption));
    if (!tbl) throw new Error('MMEVerse-Bench Table IV not found');

    const byModel = new Map<string, { score?: number; metrics: Record<string, number> }>();
    let half = 0; // 1 = Avg-9 half, 2 = Avg-18 half
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (/^Model$/i.test(name)) {
        half = /Avg-18/i.test(r[10] ?? '') ? 2 : 1;
        continue;
      }
      if (!name || /^Input Modality:/i.test(name)) continue;
      if (firstNum(r[1]) === undefined) continue;

      if (!byModel.has(name)) byModel.set(name, { metrics: {} });
      const entry = byModel.get(name)!;

      if (half === 1) {
        TOP_KEYS.forEach((k, idx) => {
          const v = firstNum(r[idx + 1]);
          if (v !== undefined) entry.metrics[k] = v;
        });
      } else if (half === 2) {
        BOT_KEYS.forEach((k, idx) => {
          const v = firstNum(r[idx + 1]);
          if (v !== undefined) entry.metrics[k] = v;
        });
        const avg18 = firstNum(r[10]);
        if (avg18 !== undefined) entry.score = avg18;
      }
    }

    // Use the disclosure in Table VI only for identical model and stage names.
    // The MME-Emotion scores in that comparison are a different evaluation.
    const comparison = tables.find((t) => /^TABLE VI\b/i.test(t.caption) && /MME-Emotion/i.test(t.caption));
    const openNames = new Set<string>();
    let inOpen = false;
    for (const [name] of comparison?.rows ?? []) {
      if (name === 'Open-source MLLMs') inOpen = true;
      else if (name === 'Closed-source MLLMs') inOpen = false;
      else if (inOpen) openNames.add(name);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, { score, metrics }] of byModel) {
      if (score === undefined) continue;
      rows.push({ model, score, metrics, ...(openNames.has(model) ? { open: true } : {}) });
    }
    return rows;
  },
};

export default board;
