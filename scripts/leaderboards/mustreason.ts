// LREC 2026. Use Table 2 for the main multimodal task and Table 5
// for the full comparison with supplied descriptions. Table 3 tests
// two partial ablations of PragCoT with Qwen2.5-Omni.
// The authors' methods/utils.py lists the checkpoints.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
const feed = 'https://aclanthology.org/2026.lrec-1.769.pdf';
const spec: [string, string][] = [
  ['Video-LLaVA', 'Video-LLaVA-7B'],
  ['VideoGPT+', 'VideoGPT+ Phi-3 Mini 4K (VCGBench)'],
  ['ShareGPT4Video', 'ShareGPT4Video-8B'],
  ['LLaVA-Next-Video', 'LLaVA-NeXT-Video-7B'],
  ['Qwen2.5VL', 'Qwen2.5-VL-7B-Instruct'],
  ['VITA', 'VITA-1.5'],
  ['Qwen2.5Omni', 'Qwen2.5-Omni-7B'],
];
const modes = [
  'Zero-shot without reasoning',
  'Zero-shot with reasoning',
  'In-context examples',
  'Multimodal chain of thought',
  'PragCoT',
];
function percent(n: string) {
  if (!/^\d+\.\d$/.test(n) || Number(n) > 100) throw Error('Invalid MUStReason percentage');
  return Number(n);
}
export function mustReasonRows(pdf: string): LeaderboardRow[] {
  const lines = pdf.split(/\r?\n/).map((s) => s.replace(/\s+/g, ' ').trim());
  const a = lines.findIndex((l) => l === 'Acc F1 Acc F1 Acc F1 Acc F1 Acc F1');
  const b = lines.findIndex((l) =>
    l.startsWith('Table 2: Performance of Video-Language Models on Sarcasm Classification'),
  );
  const c = lines.findIndex((l) => l.startsWith('Table 3: Ablation of the Decoding step'));
  const e = lines.findIndex((l) => l.startsWith('Table 5: Sarcasm classification performance'));
  if (a < 0 || b <= a || c <= b || e <= c) throw Error('Missing MUStReason comparisons');
  const main = lines.slice(a + 1, b).filter(Boolean);
  const rows: LeaderboardRow[] = [];
  if (main.length !== 7) throw Error('Incomplete MUStReason Table 2');
  for (const [i, line] of main.entries()) {
    const [label, model] = spec[i];
    const m = line.match(/^(\S+) \([^)]+\) (T\+V(?:\+A)?) (.+)$/);
    if (!m || m[1] !== label || m[2] !== (i >= 5 ? 'T+V+A' : 'T+V')) throw Error('Changed MUStReason model');
    const values = m[3].split(' ');
    if (values.length !== 10) throw Error('Changed MUStReason columns');
    for (const [k, setting] of modes.entries()) {
      const [acc, f1] = values.slice(k * 2, k * 2 + 2);
      if (k === 2 && [0, 1, 2, 5].includes(i) && acc === '-' && f1 === '-') continue;
      const metrics: Record<string, number> = { accuracy: percent(acc) };
      if (i === 6 && k === 4) {
        const controls = lines.slice(b, c).filter((l) => l.startsWith('PragCoT') && /\d+\.\d/.test(l));
        if (controls.length !== 3 || !controls[2].startsWith('PragCoT ' + acc + ' ' + f1))
          throw Error('Inconsistent MUStReason reference');
        for (const [n, name] of ['Dialogue', 'Face'].entries()) {
          const cols = controls[n].split(' ');
          if (cols.slice(0, 4).join(' ') !== 'PragCoT w/o ' + name + ' Decoding')
            throw Error('Changed MUStReason ablation');
          metrics['without' + name + 'Accuracy'] = percent(cols[4]);
          metrics['without' + name + 'F1'] = percent(cols[5]);
        }
      }
      rows.push({ model, setting, score: percent(f1), metrics, trials: 3 });
    }
  }
  const prompts = [
    ['Llama-3.1-8B-Instruct', 'Llama-3.1-8B-Instruct'],
    ['Qwen3LM-8B', 'Qwen3-8B'],
    ['Mistral-7B-Instruct-v0.3', 'Mistral-7B-Instruct-v0.3'],
    ['GPT-5', 'GPT-5'],
    spec[3],
    spec[4],
    spec[6],
  ];
  const gist = lines.slice(Math.max(c, e - 16), e);
  for (const [label, model] of prompts) {
    const match = gist.filter((l) => l.includes(label + ' ') && /\d+\.\d \d+\.\d$/.test(l));
    if (match.length !== 1) throw Error('Missing MUStReason description comparison');
    const [acc, f1] = match[0].split(' ').slice(-2);
    rows.push({
      model,
      setting: 'Supplied modality descriptions',
      score: percent(f1),
      metrics: { accuracy: percent(acc) },
    });
  }
  if (rows.length !== 38) throw Error('Unexpected MUStReason settings');
  return rows;
}
const board: Leaderboard = {
  benchmark: 'mustreason',
  url: 'https://aclanthology.org/2026.lrec-1.769/',
  feed,
  static: 'paper',
  terms:
    'Saha et al. publish the multimodal and supplied-description results in Tables 2, 3 and 5 of their LREC 2026 paper.',
  headline:
    'Macro F1 measures sarcasm classification. The best setting can use supplied descriptions of speech, sound and facial expressions.',
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    withoutDialogueF1: { name: 'Without dialogue decoding · Macro F1', unit: '%', better: 'higher' },
    withoutDialogueAccuracy: { name: 'Without dialogue decoding · Accuracy', unit: '%', better: 'higher' },
    withoutFaceF1: { name: 'Without facial decoding · Macro F1', unit: '%', better: 'higher' },
    withoutFaceAccuracy: { name: 'Without facial decoding · Accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return mustReasonRows(await pdfText(feed));
  },
};
export default board;
