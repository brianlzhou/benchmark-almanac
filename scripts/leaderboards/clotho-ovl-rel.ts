// Clotho OVL-REL Test Set. AudioBERTScore, Tables 2 to 4, pp. 9, 12 and 13.
// Section 4.1 excludes the 19 reference clips with REL below 3.5 and the corresponding synthesized clips.
// The 17 exclusions on the same page apply to PAM, a different dataset.
// The six Table 4 categories cover all 324 scored clips. The overall rows agree with Table 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://raw.githubusercontent.com/mlresearch/v312/main/assets/kishi26a/kishi26a.pdf";
const id = "clotho-ovl-rel";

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
  const p12 = table(12, ["Table 3: Evaluation results for each objective evaluation metric.", "OVL REL LCC SRCC LCC SRCC", "Proposed AudioBERTScore (AST, 13th layer)", "The Clotho OVL-REL test set)"]);
  const p9 = table(9, ["Table 2: Comparison for each feature extractor.", "OVL REL LCC SRCC LCC SRCC", "These coefficients were computed across all samples in the test set."]);
  const p13 = table(13, ["Table 4: Correlation results per category under two settings", "Category n samples Metric LCC SRCC LCC SRCC", "Overall 324"]);
  const p8 = table(8, ["we excluded 19 reference audio samples with REL scores less than 3.5"]);
  const names = ['animal','channel','natural','things','human','music'];
  const categories = ['Animal 64','Channel, environment and background 36','Natural sounds 80','Sounds of things 88','Human sounds 52','Music 4','Overall 324'];
  const fields = ['Quality','QualityRank','Relevance','RelevanceRank'];
  function scores(line: string, label: string) {
    if (!line.startsWith(label + ' ')) throw new Error('Changed Clotho label ' + label);
    const values = line.slice(label.length+1).split(' ');
    if (values.length !== 4 || !values.every(s => /^-?0\.\d{3}$/.test(s))) throw new Error('Invalid Clotho correlations');
    return values.map(Number);
  }
  function get(lines: string[], label: string) {
    const matches = lines.filter(l => l.startsWith(label + ' '));
    if (matches.length !== 1) throw new Error('Expected one Clotho row ' + label);
    return scores(matches[0], label);
  }
  const rows: LeaderboardRow[] = [];
  function add(model: string, values: number[], setting?: string, detail?: string) {
    const [score, qualityRank, relevance, relevanceRank] = values;
    const metrics: Record<string, number> = { qualityRank, relevance, relevanceRank };
    if (detail) {
      categories.forEach((category, j) => {
        const idx = p13.indexOf(category);
        if (idx < 1 || idx !== p13.lastIndexOf(category)) throw new Error('Missing Clotho category');
        const v = scores(p13[idx + (detail === 'F1max' ? -1 : 1)], detail);
        if (j < names.length) fields.forEach((suffix, k) => { metrics[names[j] + suffix] = v[k]; });
        else if (values.join('|') !== v.join('|')) throw new Error('Clotho overall differs between Tables 3 and 4');
      });
    }
    rows.push({ model, setting, score, metrics });
  }
  const max = get(p9, 'AST, 13th layer, F1max');
  if (max.join('|') !== get(p12,'F1max').join('|')) throw new Error('Clotho AST differs between Tables 2 and 3');
  add('AudioBERTScore', max, 'AST, layer 13, F1max', 'F1max');
  add('AudioBERTScore', get(p9,'ATST-Frame, 10th layer, recallmax'), 'ATST-Frame, layer 10, recallmax');
  add('AudioBERTScore', get(p9,'BYOL-A, global feature, recallmax'), 'BYOL-A, global feature, recallmax');
  add('AudioBERTScore', get(p12,'F1λ=0,p=106'), 'AST, layer 13, F1, λ = 0, p = 106');
  add('AudioBERTScore', get(p12,'F1λ=-3.5,p=106'), 'AST, layer 13, F1, λ = −3.5, p = 106', 'F1λ=-3.5,p=106');
  add('PAM', get(p12,'PAM'));
  add('CLAPScore', get(p12,'CLAPScore w/ LAION-CLAP'), 'LAION-CLAP');
  add('CLAPScore', get(p12,'CLAPScore w/ MS-CLAP'), 'MS-CLAP');
  if (rows.length !== 8) throw new Error(`${id}: expected 8 model rows`);
  return checked(rows, 8);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=12',
  feed: pdf,
  terms: "Public results from the authors' paper, AudioBERTScore, Tables 2 to 4, pp. 9, 12 and 13. See the source for terms and attribution. https://proceedings.mlr.press/v312/kishi26a.html",
  headline: "Linear correlation with overall quality ratings (OVL) across 324 synthesized clips. The authors also measure relevance (REL) and report rank correlations for both.",
  parts: {
    animalQuality: { name: "Animal OVL LCC", unit: "score", better: "higher", note: "64 audio samples.", group: "OVL LCC" },
    animalQualityRank: { name: "Animal OVL SRCC", unit: "score", better: "higher", note: "64 audio samples.", group: "OVL SRCC" },
    animalRelevance: { name: "Animal REL LCC", unit: "score", better: "higher", note: "64 audio samples.", group: "REL LCC" },
    animalRelevanceRank: { name: "Animal REL SRCC", unit: "score", better: "higher", note: "64 audio samples.", group: "REL SRCC" },
    channelQuality: { name: "Channel, environment and background OVL LCC", unit: "score", better: "higher", note: "36 audio samples.", group: "OVL LCC" },
    channelQualityRank: { name: "Channel, environment and background OVL SRCC", unit: "score", better: "higher", note: "36 audio samples.", group: "OVL SRCC" },
    channelRelevance: { name: "Channel, environment and background REL LCC", unit: "score", better: "higher", note: "36 audio samples.", group: "REL LCC" },
    channelRelevanceRank: { name: "Channel, environment and background REL SRCC", unit: "score", better: "higher", note: "36 audio samples.", group: "REL SRCC" },
    naturalQuality: { name: "Natural sounds OVL LCC", unit: "score", better: "higher", note: "80 audio samples.", group: "OVL LCC" },
    naturalQualityRank: { name: "Natural sounds OVL SRCC", unit: "score", better: "higher", note: "80 audio samples.", group: "OVL SRCC" },
    naturalRelevance: { name: "Natural sounds REL LCC", unit: "score", better: "higher", note: "80 audio samples.", group: "REL LCC" },
    naturalRelevanceRank: { name: "Natural sounds REL SRCC", unit: "score", better: "higher", note: "80 audio samples.", group: "REL SRCC" },
    thingsQuality: { name: "Sounds of things OVL LCC", unit: "score", better: "higher", note: "88 audio samples.", group: "OVL LCC" },
    thingsQualityRank: { name: "Sounds of things OVL SRCC", unit: "score", better: "higher", note: "88 audio samples.", group: "OVL SRCC" },
    thingsRelevance: { name: "Sounds of things REL LCC", unit: "score", better: "higher", note: "88 audio samples.", group: "REL LCC" },
    thingsRelevanceRank: { name: "Sounds of things REL SRCC", unit: "score", better: "higher", note: "88 audio samples.", group: "REL SRCC" },
    humanQuality: { name: "Human sounds OVL LCC", unit: "score", better: "higher", note: "52 audio samples.", group: "OVL LCC" },
    humanQualityRank: { name: "Human sounds OVL SRCC", unit: "score", better: "higher", note: "52 audio samples.", group: "OVL SRCC" },
    humanRelevance: { name: "Human sounds REL LCC", unit: "score", better: "higher", note: "52 audio samples.", group: "REL LCC" },
    humanRelevanceRank: { name: "Human sounds REL SRCC", unit: "score", better: "higher", note: "52 audio samples.", group: "REL SRCC" },
    musicQuality: { name: "Music OVL LCC", unit: "score", better: "higher", note: "4 audio samples.", group: "OVL LCC" },
    musicQualityRank: { name: "Music OVL SRCC", unit: "score", better: "higher", note: "4 audio samples.", group: "OVL SRCC" },
    musicRelevance: { name: "Music REL LCC", unit: "score", better: "higher", note: "4 audio samples.", group: "REL LCC" },
    musicRelevanceRank: { name: "Music REL SRCC", unit: "score", better: "higher", note: "4 audio samples.", group: "REL SRCC" },
  },
  stats: {
    qualityRank: { name: "OVL SRCC", unit: "score", better: "higher", note: "Spearman rank correlation with overall quality ratings." },
    relevance: { name: "REL LCC", unit: "score", better: "higher", note: "Linear correlation with text relevance ratings." },
    relevanceRank: { name: "REL SRCC", unit: "score", better: "higher", note: "Spearman rank correlation with text relevance ratings." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf));
  },
} satisfies Leaderboard;
