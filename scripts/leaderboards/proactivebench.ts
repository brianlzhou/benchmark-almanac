import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.19466';

// ProactiveBench uses LaTeX \multirow{-k} placing the family label on the middle/last row of a block.
// Resolve each row's true family by grouping consecutive rows deterministically.
function resolveModelRows(rows: string[][]): { model: string; row: string[] }[] {
  const data = rows.filter(r => r.length >= 18 && !/^(family|ROD|)$/i.test(cleanText(r[1] || '')));
  // Identify exact family block for each row based on non-empty markers & model labels
  const out: { model: string; row: string[] }[] = [];
  let seenInstructBlip = false;
  let seenQwen25 = false;
  let seenPhi4 = false;

  for (const r of data) {
    const fam = cleanText(r[0] || '');
    const mod = cleanText(r[1] || '');
    if (fam === 'InstructBLIP') {
      seenInstructBlip = true;
      out.push({ model: 'InstructBLIP-Vicuna-7B', row: r });
    } else if (fam === 'LLaVA-1.5') {
      out.push({ model: 'LLaVA-v1.5-7B', row: r });
    } else if (mod === 'Mistral-7B') {
      out.push({ model: 'LLaVA-NeXT-Mistral-7B', row: r });
    } else if (mod === 'Vicuna-7B') {
      out.push({ model: 'LLaVA-NeXT-Vicuna-7B', row: r });
    } else if (mod === '0.5B') {
      out.push({ model: 'LLaVA-OneVision-0.5B', row: r });
    } else if (fam === 'LLaVA-OV' && mod === '7B') {
      out.push({ model: 'LLaVA-OneVision-7B', row: r });
    } else if (!seenInstructBlip && mod === '72B') {
      out.push({ model: 'LLaVA-OneVision-72B', row: r });
    } else if (fam === 'SmolVLM2') {
      out.push({ model: 'SmolVLM2-2.2B-Instruct', row: r });
    } else if (fam === 'Idefics3') {
      out.push({ model: 'Idefics3-8B-Llama3', row: r });
    } else if (seenInstructBlip && !seenQwen25 && /^(3B|7B|32B|72B)$/.test(mod)) {
      if (fam === 'Qwen-2.5-VL' || mod === '72B') seenQwen25 = true;
      out.push({ model: `Qwen2.5-VL-${mod}-Instruct`, row: r });
    } else if (seenQwen25 && !seenPhi4 && /^(1B|2B|8B|38B|78B)$/.test(mod)) {
      out.push({ model: `InternVL3-${mod}`, row: r });
    } else if (fam === 'Phi-4-Multimodal') {
      seenPhi4 = true;
      out.push({ model: 'Phi-4-Multimodal', row: r });
    } else if (/^(o4-mini|GPT-4\.1|GPT-5\.2)$/i.test(mod)) {
      out.push({ model: guardSnapshot(mod), row: r });
    }
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'proactivebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'MCQA evaluation results without and with proactive-suggestion hints across seven visual datasets (Tables 1 and 7) in ProactiveBench (arXiv:2603.19466, CC BY 4.0).',
  headline: 'Average MCQA accuracy (%) across seven proactive visual clarification splits (ROD, VSOD, MVP-N, IN-C, QD, CIT, and COCO) in standard and hinted settings.',
  parts: {
    rod: { name: 'ROD', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on ROD occluded objects split (Tables 1 and 7).' },
    vsod: { name: 'VSOD', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on VSOD split (Tables 1 and 7).' },
    mvpN: { name: 'MVP-N', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on MVP-N split (Tables 1 and 7).' },
    inC: { name: 'IN-C', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on ImageNet-C corrupted images split (Tables 1 and 7).' },
    qd: { name: 'QD', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on QuickDraw sketch split (Tables 1 and 7).' },
    cit: { name: 'CIT', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on CIT split (Tables 1 and 7).' },
    coco: { name: 'COCO', unit: '%', better: 'higher', note: 'MCQA accuracy (%) on COCO split (Tables 1 and 7).' },
  },
  stats: {
    psr: { name: 'Proactive Suggestion Rate', unit: 'count', better: 'higher', note: 'Average number of proactive human interventions requested per query across all seven splits (Tables 1 and 7).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t1 = findTable(html, /Table\s+1\s*:.*MCQA results on ProactiveBench\./i);
    const t7 = findTable(html, /Table\s+7\s*:.*MCQA results on ProactiveBench by hinting/i);
    const entries: LeaderboardRow[] = [];

    const emit = (rows: string[][], setting: string) => {
      for (const { model, row } of resolveModelRows(rows)) {
        const avgAcc = num(row[16]);
        if (avgAcc == null) continue;
        const metrics: Record<string, number> = {};
        const splitKeys = ['rod', 'vsod', 'mvpN', 'inC', 'qd', 'cit', 'coco'];
        for (let i = 0; i < splitKeys.length; i++) {
          const v = num(row[2 + i * 2]);
          if (v != null) metrics[splitKeys[i]] = v;
        }
        const psr = num(row[17]);
        if (psr != null) metrics.psr = psr;
        entries.push({ model, setting, score: avgAcc, metrics });
      }
    };

    emit(t1.rows, 'mcqa');
    emit(t7.rows, 'mcqa-hint');
    return entries;
  },
};

export default board;
