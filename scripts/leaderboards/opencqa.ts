// The 2022 proceedings PDF uses a private-use font. Its ASCII glyphs
// map to code point 0xf120 minus the ASCII value. Accept plain text too.
// Table 2 compares three input settings on the same test questions.
// Tables 3, 5 and 6 supply controls and chart extraction measures.
// Table 7 has five chart-type slices for VLT5 in two of those settings.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
const feed = 'https://aclanthology.org/2022.emnlp-main.811.pdf';
const chartTypes = ['Bar', 'Line', 'Pie', 'Area', 'Scatter'];
const stats: Record<string, BoardStat> = {
  rouge1: { name: 'ROUGE-1 F1', unit: '%', better: 'higher' },
  rouge2: { name: 'ROUGE-2 F1', unit: '%', better: 'higher' },
  selection: { name: 'Content selection', unit: '%', better: 'higher' },
  bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
  cider: { name: 'CIDEr', unit: 'score', better: 'higher' },
  bertScore: { name: 'BERTScore', unit: '%', better: 'higher' },
  bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
};
for (const chart of chartTypes)
  for (const key of ['rouge1', 'rouge2', 'bleurt', 'cider', 'bertScore'])
    stats[key + chart] = { ...stats[key], name: stats[key].name + ' · ' + chart };

const outcomes: Record<string, BoardStat> = {
  rouge1: stats.rouge1,
  rouge2: stats.rouge2,
  rougeL: { name: 'ROUGE-L F1', unit: '%', better: 'higher' },
  selection: stats.selection,
  bleurt: stats.bleurt,
  cider: stats.cider,
  bertScore: stats.bertScore,
  bleu: stats.bleu,
};
for (const [key, label] of Object.entries({
  boxes: 'With bounding boxes',
  onlyQuestion: 'Question only',
  onlySummary: 'Summary only',
}))
  for (const [k, item] of Object.entries(outcomes)) stats[key + k] = { ...item, name: label + ' · ' + item.name };
for (const key of ['Precision', 'Recall', 'Coverage'])
  for (const label of ['', 'boxes'])
    stats[label + 'cef' + key] = {
      name: (label ? 'With bounding boxes · ' : '') + 'Chart extraction factor · ' + key,
      unit: '%',
    };
function read(s: string, expected: number) {
  const fields = s
    .replace(/%/g, '')
    .trim()
    .split(/[\/\s]+/);
  if (fields.length !== expected || fields.some((v) => !/^-?\d+\.\d+$/.test(v) || Math.abs(Number(v)) > 100))
    throw Error('Invalid OpenCQA measures');
  return fields.map(Number);
}

function addControls(raw: string, rows: LeaderboardRow[]) {
  const first = raw.indexOf('Setup 1:With Article Provided');
  const end = raw.indexOf('Table 5: Ablation study results', first);
  if (first < 0 || end < 0) throw Error('Missing OpenCQA bounding boxes');
  const subset = raw.slice(first, end);
  const boxRows = [...subset.matchAll(/\bBboxes-(\w+) (?:Extractive|Generative) ([\d.% /-]+)/gi)];
  const check = [...subset.matchAll(/(?:^|\n) (\w+) (?:Extractive|Generative) ([\d.% /-]+)/g)];
  if (boxRows.length !== rows.length || check.length !== rows.length) throw Error('Incomplete OpenCQA bounding boxes');
  for (const [i, row] of rows.entries()) {
    const metrics = row.metrics!;
    const base = read(check[i][2], 8);
    const boxes = read(boxRows[i][2], 8);
    if (!row.model.startsWith(boxRows[i][1] + ' ') || check[i][1] !== boxRows[i][1])
      throw Error('Changed OpenCQA comparison');
    for (const [j, k] of Object.keys(outcomes).entries()) {
      if (base[j] !== (k === 'rougeL' ? row.score : metrics[k])) throw Error('OpenCQA control does not agree');
      metrics['boxes' + k] = boxes[j];
    }
  }
  const table6 = raw.slice(end, raw.indexOf('Table 6: Chart Extraction Factor', end));
  const cef = [...table6.matchAll(/(?:^|\n) (Bboxes-)?((?:VL)?T5) ([\d.]+)% ([\d.]+)% ([\d.]+)%/g)];
  if (cef.length !== 12) throw Error('Incomplete OpenCQA extraction factors');
  for (const [i, m] of cef.entries()) {
    const setting = sets[Math.floor(i / 4)];
    const row = rows.find((r) => r.model === m[2] + ' (OpenCQA)' && r.setting === setting);
    if (!row || !!m[1] !== !(i % 2) || m[2] !== (i % 4 < 2 ? 'VLT5' : 'T5'))
      throw Error('Changed OpenCQA extraction factors');
    const values = read(m.slice(3).join(' '), 3);
    for (const [j, key] of ['Precision', 'Recall', 'Coverage'].entries())
      row.metrics![(m[1] ? 'boxes' : '') + 'cef' + key] = values[j];
  }
  const controls = [...raw.matchAll(/(?:^|\n) ((?:VL)?T5)-Only (Question|Summary) ([\d.% /-]+)/g)];
  if (controls.length !== 4) throw Error('Incomplete OpenCQA prompts');
  for (const [i, m] of controls.entries()) {
    if (m[1] !== (i < 2 ? 'T5' : 'VLT5') || m[2] !== (i % 2 ? 'Summary' : 'Question'))
      throw Error('Changed OpenCQA prompt');
    const row = rows.find((r) => r.model === m[1] + ' (OpenCQA)' && r.setting === sets[1])!;
    const values = read(m[3], 8);
    for (const [j, k] of Object.keys(outcomes).entries()) row.metrics!['only' + m[2] + k] = values[j];
  }
}
export function openCqaRows(pdf: string): LeaderboardRow[] {
  const raw = pdf
    .replace(/[\uf0a2-\uf0ff]/g, (g) => String.fromCharCode(0xf120 - g.charCodeAt(0)))
    .replace(/[ \t]+/g, ' ');
  const start = raw.indexOf('Setup 1: With Article Provided'),
    end = raw.indexOf('Table 2: Evaluation results for different models on the test set.', start);
  if (start === -1 || end === -1 || !raw.includes('ROUGE_-F (1/2/L)')) throw Error('Unexpected OpenCQA paper');
  const setups = ['With Article Provided', 'With Summary Provided', 'Without Summary Provided'];
  const models = ['BERTQA', 'ELECTRA', 'BART', 'T5', 'VLT5', 'GPT2', 'CODR'];
  let mode = -1,
    count = 0;
  const rows: LeaderboardRow[] = [];
  for (const line of raw
    .slice(start, end)
    .trim()
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    if (line.startsWith('Setup ')) {
      if (mode >= 0 && count !== 7) throw Error('Incomplete OpenCQA input setting');
      mode++;
      if (line !== 'Setup ' + (mode + 1) + ': ' + setups[mode]) throw Error('Unexpected OpenCQA setting');
      count = mode === 2 ? 2 : 0;
      continue;
    }
    const match = line.match(/^(\S+) (Extractive|Generative) (.*)$/);
    if (!match || match[1] !== models[count++]) throw Error('Changed OpenCQA model');
    const [rouge1, rouge2, score, selection, bleurt, cider, bertScore, bleu] = read(match[3], 8);
    if ([rouge1, rouge2, score, selection, cider, bertScore, bleu].some((n) => n < 0))
      throw Error('Negative OpenCQA rate');
    const metrics: Record<string, number> = { rouge1, rouge2, selection, bleurt, cider, bertScore, bleu };
    if (match[1] === 'VLT5' && mode >= 1) {
      const head = mode === 2 ? 'VLT5 (Without Summary)' : 'VLT5 (With Summary)';
      const section = raw
        .slice(raw.lastIndexOf(head))
        .split(/\r?\n/)
        .slice(1, 6)
        .map((l) => l.trim());
      if (section[0] !== chartTypes.join(' ')) throw Error('Missing OpenCQA chart types');
      for (const [i, prefix] of ['ROUGE', 'BLEURT', 'CIDEr', 'BERTScore'].entries()) {
        const line = section[i + 1];
        if (!line?.startsWith(prefix + ' ')) throw Error('Missing OpenCQA chart measurements');
        const values = read(line.replace(/^\S+ \D*?(?=-?\d)/, ''), i === 0 ? 15 : 5);
        for (const [j, chart] of chartTypes.entries()) {
          if (i === 0) {
            metrics['rouge1' + chart] = values[j * 3];
            metrics['rouge2' + chart] = values[j * 3 + 1];
            metrics[chart] = values[j * 3 + 2];
          } else metrics[['', 'bleurt', 'cider', 'bertScore'][i] + chart] = values[j];
        }
      }
    }
    // Each system was adapted for OpenCQA. A generic T5 or GPT-2 label would attribute it to an unmodified base model.
    rows.push({ model: match[1] + ' (OpenCQA)', setting: sets[mode], score, metrics });
  }
  if (rows.length !== 19 || mode !== 2 || count !== 7) throw Error('Incomplete OpenCQA comparison');
  addControls(raw, rows);
  return rows;
}
const sets = ['Article provided', 'Summary provided', 'No summary'];
const board: Leaderboard = {
  benchmark: 'opencqa',
  url: 'https://aclanthology.org/2022.emnlp-main.811/',
  feed,
  static: 'paper',
  terms: 'Kantharaj et al. publish these test results in Tables 2, 3, 5, 6 and 7 of EMNLP 2022 under CC BY 4.0.',
  headline:
    'We use ROUGE-L F1 on the full test set. The best setting for a model can include the article or a chart summary.',
  parts: Object.fromEntries(chartTypes.map((name) => [name, { name, group: 'Chart type' }])),
  stats,
  async fetch() {
    return openCqaRows(await pdfText(feed));
  },
};
export default board;
