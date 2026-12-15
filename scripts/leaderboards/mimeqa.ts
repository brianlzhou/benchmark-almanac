// Li et al., NeurIPS 2025. Table 1 is the full 806-question test. The
// language-only columns, title ablation and chain-of-thought are side metrics.
// Tables 2 and 3 use separate training splits. Table 8 adds o3.
// Appendix C.2 and the four official open-model evaluation scripts identify
// the checkpoints. The closed APIs lack a stable snapshot in the report.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
const feed =
  'https://proceedings.neurips.cc/paper_files/paper/2025/file/cf768b0baf577081e337020d650dd727-Paper-Datasets_and_Benchmarks_Track.pdf';
const models = new Map([
  ['Qwen2.5-VL', 'Qwen2.5-VL-72B'],
  ['LLaVA-Video', 'LLaVA-Video-72B-Qwen2'],
  ['InternVL2.5', 'InternVL2_5-78B'],
  ['VideoLLaMA3', 'VideoLLaMA3-7B'],
  ['GPT-4o', 'GPT-4o'],
  ['Gemini-1.5-Pro', 'Gemini-1.5-Pro'],
  ['Gemini-2.5-Pro', 'Gemini-2.5-Pro'],
]);
const parts = {
  grounding: 'Grounding the imagined',
  intention: 'Intention',
  affect: 'Affect recognition',
  temporal: 'Temporal',
  theory: 'Theory of mind',
  social: 'Social judgment',
  memory: 'Working memory',
};
const stats: Record<string, BoardStat> = {
  textOnly: {
    name: 'Text only',
    unit: '%',
    better: 'higher',
    note: 'The model receives the question without the video.',
  },
  withTitle: { name: 'With the video title', unit: '%', better: 'higher' },
  chainOfThought: { name: 'Chain-of-thought prompting', unit: '%', better: 'higher' },
};
for (const [key, name] of Object.entries(parts)) {
  stats['textOnly_' + key] = { name: 'Text only · ' + name, unit: '%', better: 'higher' };
  stats['withTitle_' + key] = { name: 'With the title · ' + name, unit: '%', better: 'higher' };
}
function rates(raw: string[], n: number) {
  if (raw.length !== n || !raw.every((s) => /^\d+\.\d$/.test(s) && Number(s) <= 100))
    throw Error('Invalid MimeQA percentages');
  return raw.map(Number);
}
export function mimeRows(pdf: string): LeaderboardRow[] {
  const raw = pdf.replace(/\s+/g, ' ');
  function block(a: string, b: string) {
    const start = raw.indexOf(a);
    const end = raw.indexOf(b, start + a.length);
    if (start === -1 || end === -1) throw Error('Missing MimeQA table');
    return raw.slice(start + a.length, end).trim();
  }
  const main = block('VL L '.repeat(8), 'Human 86.0');
  const text = block('Model With Text Without Text', 'without text in Table 4.');
  const title = rates(block('Qwen2.5-VL (with title)', 'Qwen2.5-VL (without title)').split(' '), 8);
  const thoughts = block('Model Without CoT With CoT', 'Table 7: Performance correlation');
  const last = block('Table 8: GPT-o3 accuracy', 'Human 86.0');
  const keys = Object.keys(parts);
  const rows: LeaderboardRow[] = [];
  for (const [label, model] of models) {
    const esc = label.replaceAll('.', '\\.');
    const table = main.match(new RegExp(esc + ' \\[\\d+\\] ([\\d. ]+)'));
    const side = text.match(new RegExp(esc + ' \\[\\d+\\] ([\\d.]+) ([\\d.]+)'));
    if (!table || !side) throw Error('Missing MimeQA model ' + label);
    const values = rates(table[1].trim().split(' '), 16);
    const [withText, withoutText] = rates(side.slice(1), 2);
    const metrics: Record<string, number> = { textOnly: values[1], withText, withoutText };
    for (const [j, k] of keys.entries()) {
      metrics[k] = values[2 * j + 2];
      metrics['textOnly_' + k] = values[2 * j + 3];
    }
    const cot = thoughts.match(new RegExp(esc + ' ([\\d.]+)% ([\\d.]+)%'));
    if (cot) {
      const [base, other] = rates(cot.slice(1), 2);
      if (base !== values[0]) throw Error('Changed MimeQA control');
      metrics.chainOfThought = other;
    }
    if (label === 'Qwen2.5-VL') {
      metrics.withTitle = title[0];
      for (const [j, k] of keys.entries()) metrics['withTitle_' + k] = title[j + 1];
    }
    rows.push({ model: guardAmbiguousModel(model), score: values[0], metrics });
  }
  const o3 = rates((last.match(/(?:^| )GPT-o3 ([\d. ]+)$/)?.[1] ?? '').split(' '), 8);
  rows.push({ model: 'o3', score: o3[0], metrics: Object.fromEntries(keys.map((k, i) => [k, o3[i + 1]])) });
  if (rows.filter((r) => r.metrics?.chainOfThought != null).length !== 5) throw Error('Incomplete MimeQA controls');
  return rows;
}
const board: Leaderboard = {
  benchmark: 'mimeqa',
  url: 'https://proceedings.neurips.cc/paper_files/paper/2025/hash/cf768b0baf577081e337020d650dd727-Abstract-Datasets_and_Benchmarks_Track.html',
  feed,
  static: 'paper',
  terms: 'Li et al. publish Tables 1, 4, 5, 6 and 8 in the NeurIPS 2025 Datasets and Benchmarks proceedings.',
  headline:
    'GPT-4o judges whether answers match the reference meaning across 806 questions. We use the video and question setting in Tables 1 and 8.',
  parts: {
    ...parts,
    withText: { name: 'Text in the video', group: 'Visible text' },
    withoutText: { name: 'No text in the video', group: 'Visible text' },
  },
  stats,
  async fetch() {
    return mimeRows(await pdfText(feed));
  },
};
export default board;
