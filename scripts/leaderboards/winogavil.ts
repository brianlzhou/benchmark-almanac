// WinoGAViL. Tables 4 to 7, pp. 8 to 10.
// The abstract cites ViLT at 52%, matching the 10 and 12 candidate column. Ignore the separate SWOW baseline dataset.
// Table 5 compares CLIP ViT-B/32 on five sampled test sets. Table 6 measures category accuracy on a labeled sample.
// The three textual methods in Table 7 use OFA captions. Preserve the caption model alongside each textual model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://proceedings.neurips.cc/paper_files/paper/2022/file/a96fe863f85c59789bba63588a9557b4-Paper-Datasets_and_Benchmarks.pdf";
const id = "winogavil";

export function parsePaper(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[]) {
    const lines = (pages[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const p8 = table(8, ["Table 4: Zero-shot models performance on the", "Model Game SWOW", "# Candidates 10 & 12 5 & 6 5&6", "Table 5: Supervised models perfor-", "# Candidates 10 & 12 5&6"]);
  const p10 = table(10, ["Table 7: Results of textual models", "Model Game SWOW", "# Candidates 10 & 12 5 & 6 5&6"]);
  const p9 = table(9, ["Table 6: Results for different association categories", "# Items % Model % Humans", "We take OFA [26]"]);
  const p7 = table(7, ["We use CLIP (VIT-B/32) model", "we repeat five experiments with different random seeds", "with 290M parameters", "with 111M parameters", "with 216M parameters"]);
  const p6 = table(6, ["RN50, ViT-B/32, ViT-L/14 and RN50x64/14 with 100M, 150M, 430M and 620M parameters"]);
  const p1 = table(1, ["best model (ViLT) achieves a score of 52%"]);
  const rows: LeaderboardRow[] = [];
  const sizes: Record<string, number> = { 'CLIP-RN50x64/14': 0.62, 'CLIP-VIT-L/14': 0.43, 'CLIP-VIT-B/32': 0.15,
    'CLIP-RN50': 0.1, 'CLIP-ViL': 0.29, ViLT: 0.111, 'X-VLM': 0.216 };
  const categories: Record<string, number> = {};
  const keys = ['salient', 'nonsalient', 'concept', 'activity', 'counting', 'colors'];
  for (const line of p9) {
    const m = line.match(/(?:Visually salient|Visually non-salient|Concept related|Activity|Counting|Colors) \d+ (\d+) \d+$/);
    if (m) categories[keys[Object.keys(categories).length]] = Number(m[1]);
  }
  if (Object.keys(categories).length !== 6) throw new Error('Missing WinoGAViL association types');
  for (const line of p8) {
    const m = line.match(/(?:^| )(\S+) (\d+) (\d+) \d+$/);
    if (m && Object.hasOwn(sizes, m[1])) {
      const model = m[1];
      const metrics: Record<string, number> = { small: Number(m[3]) };
      if (model === 'CLIP-VIT-B/32') Object.assign(metrics, categories);
      rows.push({ model, params: sizes[model], setting: 'Zero-shot', score: Number(m[2]), metrics });
    }
    const sample = line.match(/^(Zero-Shot|Supervised) (\d+) ± (\d+) (\d+) ± (\d+)$/);
    if (sample) {
      const [, mode, score, std, small, smallStd] = sample;
      const setting = (mode === 'Zero-Shot' ? 'Zero-shot' : mode) + ', sampled test sets';
      rows.push({ model: 'CLIP-VIT-B/32', params: 0.15, trials: 5, setting, score: Number(score),
        metrics: { small: Number(small), std: Number(std), smallStd: Number(smallStd) } });
    }
  }
  for (const line of p10) {
    const m = line.match(/(?:^| )(MPNet(?: QA)?|Distil RoBERTa) (\d+) (\d+) \d+$/);
    if (m) rows.push({ model: m[1], models: [m[1], 'OFA'], setting: 'OFA image captions', score: Number(m[2]), metrics: { small: Number(m[3]) } });
  }
  if (rows.length !== 12) throw new Error(`${id}: expected 12 model rows`);
  return checked(rows, 12);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=8',
  feed: pdf,
  terms: "Public results from the authors' paper, Tables 4 to 7, pp. 8 to 10. See the source for terms and attribution. https://neurips.cc/virtual/2022/poster/55689",
  headline: "Jaccard index in WinoGAViL games with 10 or 12 candidates. The authors report the smaller games separately. The supervised comparison uses five sampled test sets.",
  parts: {
    small: { name: "5 and 6 candidates", unit: "%", better: "higher", note: "Jaccard index on the smaller games.", group: "Game size" },
    salient: { name: "Visually salient accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
    nonsalient: { name: "Visually non-salient accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
    concept: { name: "Concept related accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
    activity: { name: "Activity accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
    counting: { name: "Counting accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
    colors: { name: "Colors accuracy", unit: "%", better: "higher", note: "Accuracy on hand-labeled associations from the 10- and 12-candidate games.", group: "Association category" },
  },
  stats: {
    std: { name: "Jaccard standard deviation", unit: "score", note: "Percentage points across five sampled test sets." },
    smallStd: { name: "Small-game standard deviation", unit: "score", note: "Percentage points across five sampled test sets." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
