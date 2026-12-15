import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.03965';

// Section 4.1 explicitly names each modality group's models:
// General-Text: GPT-oss-20B, Qwen-2.5-14B, Mistral-7B, LLaMa-3.2-3B, Gemma-3-1B
// Image-Text: GPT-5, GPT-5-mini, GPT-5-nano, GPT-4.1, Mistral-3.1-24B, Gemma-3-12B, LLaMa-3.2-11B, Sa2VA-8B, Qwen-2.5-VL-7B, Qwen-2-VL-7B, Cosmos-7B, LLaVa-1.6-7B
// Audio-Text: Voxtral-24B, DeSTA-2.5-Audio-8B, Qwen-2.5-Omni-7B, Qwen-2-Audio-7B, Gemma-3n-E4B
function resolveSectionModel(section: string, raw: string): string {
  if (section === 'general-text') {
    if (/^GPT-oss \(20B\)$/i.test(raw)) return 'gpt-oss-20b';
    if (/^Qwen-2\.5 \(14B\)$/i.test(raw)) return 'Qwen2.5-14B-Instruct';
    if (/^Mistral \(7B\)$/i.test(raw)) return 'Mistral-7B';
    if (/^LLaMa-3\.2 \(3B\)$/i.test(raw)) return 'Llama-3.2-3B-Instruct';
    if (/^Gemma-3 \(1B\)$/i.test(raw)) return 'Gemma-3-1B-IT';
  }
  if (section === 'image-text') {
    if (/^Mistral-3\.1 \(24B\)$/i.test(raw)) return 'Mistral-Small-3.1-24B-Instruct';
    if (/^Gemma-3 \(12B\)$/i.test(raw)) return 'Gemma-3-12B-IT';
    if (/^LLaMa-3\.2 \(11B\)$/i.test(raw)) return 'Llama-3.2-11B-Vision-Instruct';
    if (/^Qwen-2\.5 \(7B\)$/i.test(raw)) return 'Qwen2.5-VL-7B-Instruct';
    if (/^Qwen-2 \(7B\)$/i.test(raw)) return 'Qwen2-VL-7B-Instruct';
    if (/^Cosmos \(7B\)$/i.test(raw)) return 'Cosmos-Reason1-7B';
    if (/^LLaVa-1\.6 \(7B\)$/i.test(raw)) return 'LLaVA-1.6-7B';
  }
  if (section === 'audio-text') {
    if (/^Voxtral \(24B\)$/i.test(raw)) return 'Voxtral-Small-24B-2507';
    if (/^DeSTA-2\.5 \(8B\)$/i.test(raw)) return 'DeSTA-2.5-Audio-8B';
    if (/^Qwen-2\.5 \(7B\)$/i.test(raw)) return 'Qwen2.5-Omni-7B';
    if (/^Qwen-2 \(7B\)$/i.test(raw)) return 'Qwen2-Audio-7B-Instruct';
    if (/^Gemma-3n \(8B\)$/i.test(raw)) return 'Gemma-3n-E4B-IT';
  }
  return raw;
}

export default {
  benchmark: 'fincall-surprise',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FinCall-Surprise (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'Overall earnings surprise prediction accuracy (%) on FinCall-Surprise from Table 2 (scaled from 0 to 1 into percentage points), with annual 2019 to 2021 accuracies in parts and overall precision, recall, and F1 in stats.',
  parts: {
    y2019: { name: '2019 Accuracy', group: 'Year' },
    y2020: { name: '2020 Accuracy', group: 'Year' },
    y2021: { name: '2021 Accuracy', group: 'Year' },
  },
  stats: {
    precision: { name: 'Overall Precision', unit: '%', better: 'higher' },
    recall: { name: 'Overall Recall', unit: '%', better: 'higher' },
    f1: { name: 'Overall F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2:/i.test(x.caption) && /FinCall-Surprise/i.test(x.caption));
    if (!t) throw new Error('fincall-surprise: Table 2 not found');

    let section = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^(?:General-Text|Finance-FT|Image-Text|Audio-Text)$/i.test(raw)) {
        section = raw.toLowerCase();
        continue;
      }
      const acc = firstNum(r[13]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['y2019', 1], ['y2020', 5], ['y2021', 9],
        ['precision', 14], ['recall', 15], ['f1', 16],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v * 100, 1);
      }
      rows.push({
        model: guardSnapshot(resolveSectionModel(section, raw)),
        score: round(acc * 100, 1),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`fincall-surprise: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
