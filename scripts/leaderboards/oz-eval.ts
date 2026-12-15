import { cleanCell, round } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://huggingface.co/datasets/DjMel/oz-eval';
const FEED = 'https://huggingface.co/datasets/DjMel/oz-eval/raw/main/README.md';

export default {
  benchmark: 'oz-eval',
  url: SITE,
  feed: FEED,
  terms:
    'Live evaluation table published in the DjMel/oz-eval Hugging Face dataset README (Serbian general knowledge multiple-choice evaluation, zero-shot via LightEval).',
  headline:
    'Zero-shot accuracy (%) on the Serbian general-knowledge multiple-choice OZ-Eval benchmark from the DjMel/oz-eval dataset card. Higher is better. Quantized 4-bit checkpoints keep their [4bit] suffix separate from full-precision catalog entries.',
  aliases: {
    'GPT-4-0125-preview': 'gpt-4-turbo-jan-2024',
    'GPT-4o-2024-05-13': 'gpt-4o-may-2024',
    'GPT-3.5-turbo-0125': 'gpt-3-5-turbo-jan-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'Qwen2-7B-instruct': 'qwen2-7b-instruct',
    'Llama3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const res = await fetch(FEED);
    if (!res.ok) throw new Error(`oz-eval: HTTP ${res.status}`);
    const md = await res.text();
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let inTable = false;
    for (const line of md.split(/\r?\n/)) {
      const t = line.trim();
      if (/^\|\s*Model\s*\|\s*Size\s*\|\s*Accuracy/i.test(t)) {
        inTable = true;
        continue;
      }
      if (!inTable) continue;
      if (!t.startsWith('|')) {
        if (rows.length > 0) break;
        continue;
      }
      const cells = t
        .slice(1, t.endsWith('|') ? -1 : undefined)
        .split('|')
        .map((c) => {
          const stripped = c.trim().replace(/^\[(.+)\]\([^)]*\)$/, '$1');
          return cleanCell(stripped.replace(/\\\[/g, '[').replace(/\\\]/g, ']'));
        });
      if (cells.length < 3 || /^[-:]+$/.test(cells[0])) continue;
      const model = cells[0].trim();
      const acc = Number(cells[2]);
      if (!model || !Number.isFinite(acc)) continue;
      const key = model.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const score = round(acc <= 1 ? acc * 100 : acc, 2);
      const sizeM = cells[1].match(/^(\d+(?:\.\d+)?)B$/i);
      const params = sizeM ? Number(sizeM[1]) : undefined;
      rows.push({
        model,
        score,
        ...(params ? { params } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`oz-eval: expected >=15 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
