// Perception Encoder Table 5, OpenCLIP's DataComp evaluation and the
// Vision Classifier Arena authors' comparison on the 6,149-image test split.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { sourceTable, numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';

const feed = 'https://arxiv.org/html/2504.13181';
const clip = 'mlfoundations/open_clip';
const clipRef = '29b90b8dde9125c479c0ddbab477310f665a0435';
const arena = 'cshbli/vision-classifier-arena';
const arenaRef = 'a1ef2b8f341c999c53926c999c42d2c14823bcdd';
const sources = {
  openclip: {
    name: 'OpenCLIP',
    url: 'https://github.com/' + clip + '/blob/' + clipRef + '/docs/openclip_results.csv',
    feed: 'https://raw.githubusercontent.com/' + clip + '/' + clipRef + '/docs/openclip_results.csv',
    terms: 'The OpenCLIP authors publish their zero-shot evaluation in a public GitHub repository.',
  },
  arena: {
    name: 'Vision Classifier Arena',
    url: 'https://github.com/' + arena + '/tree/' + arenaRef + '#benchmark-results-on-oxford-flowers-102',
    feed: 'https://raw.githubusercontent.com/' + arena + '/' + arenaRef + '/README.md',
    terms: 'The experimenter publishes the test comparison and training scripts in a public GitHub repository.',
  },
};

async function archived(source: keyof typeof sources, sha: string) {
  const text = await fetchText(sources[source].feed);
  if (createHash('sha256').update(text).digest('hex') !== sha) throw new Error('Changed Oxford Flowers source ' + source);
  return text;
}

// Shift the decimal point in the reported fractional accuracy, retaining its precision.
function percentage(fraction: string): number {
  const match = /^0\.(\d{3,4})$/.exec(fraction);
  if (!match) throw new Error('Unexpected Oxford Flowers accuracy ' + fraction);
  return Number(match[1]) / (match[1].length === 4 ? 100 : 10);
}

async function openClipResults(): Promise<LeaderboardRow[]> {
  const csv = await archived('openclip', '6b3f9313e2e24691b31ab69b534b2553165be1a975dd149ee9b4a7facb384d21');
  const rows = parseCsv(csv);
  // In this release factory.py uses load_openai_model for both spellings.
  // The three pairs point to the same weights and repeat every result.
  const redundant = new Set(['ViT-B-32-quickgelu', 'RN101-quickgelu', 'RN50-quickgelu']);
  return checked(rows.flatMap(row => {
    const { name, pretrained } = row;
    if (pretrained === 'openai' && redundant.has(name)) return [];
    // All 38 cells repeat the DataComp-S row. The CommonPool image baseline
    // disagrees with both docs/datacomp_models.md and the official DataComp site.
    if (pretrained === 'commonpool_s_image_s13m_b4k') return [];
    const fraction = row['Oxford Flowers-102'];
    return [{
      source: 'openclip',
      model: name + ' (' + pretrained + ')',
      setting: 'Zero-shot, DataComp balanced accuracy',
      score: percentage(fraction),
      params: numberIn(row['params (M)'] + 'e-3'),
      metrics: {
        published: numberIn(fraction),
        parameters: numberIn(row['params (M)']),
        flops: numberIn(row['FLOPs (B)']),
      },
    }];
  }), 117);
}

async function arenaResults(): Promise<LeaderboardRow[]> {
  const readme = await archived('arena', 'cdef03d885daf7cb6ccbc6ae0a8f16176ebc854988ef15e3209672cbbe37fd03');
  const table = reviewedTable(markdownTables(readme), 'b0d52924d6fedab0457e');
  const lines = readme.split(/\r?\n/);
  const lora = 'LoRA rank 8, alpha 16, dropout 0.05';
  const dataComp = 'ViT-B-16 (datacomp_xl_s13b_b90k)';
  // The line in each run analysis gives the selected epoch, time and model size.
  const settings: [string, string, number][] = [
    ['Torchvision ResNet50 (IMAGENET1K_V2)', 'Full fine-tuning', 238],
    ['ConvNeXt-Base', 'Full fine-tuning', 264],
    ['ConvNeXt-Base', lora, 290],
    ['DINOv3 ViT-B/16 (LVD-1689M)', 'Linear probe', 319],
    ['DINOv3 ViT-B/16 (LVD-1689M)', 'MLP head, width 512, dropout 0.2', 352],
    ['Torchvision ViT-B/16 (IMAGENET1K_V1)', 'Full fine-tuning', 381],
    ['Torchvision ViT-B/16 (IMAGENET1K_V1)', lora, 414],
    ['Swin-B', 'Full fine-tuning', 443],
    ['Swin-B', lora, 476],
    [dataComp, 'Zero-shot, four prompt templates', 509],
    [dataComp, 'Linear probe', 540],
  ];
  // The authors give four decimal places for both DINOv3 results at line 357.
  const detail = lines[356].match(/test bacc \*\*(0\.\d{4}) vs (0\.\d{4})\*\*/);
  if (!detail) throw new Error('Missing DINOv3 balanced accuracy comparison');
  return checked(table.slice(1).map(([method, , validation, accuracy, printed, macro], idx) => {
    const [model, protocol, line] = settings[idx];
    const notes = lines[line - 1].replaceAll('*', '');
    const size = notes.match(/(?:Model |Reported |\/ )(\d+\.\d)M/);
    const elapsed = notes.match(/~(\d+\.\d) min/);
    if (!size || !elapsed) throw new Error('Missing run details for ' + method);
    const parameters = numberIn(size[1]);
    const metrics: Record<string, number> = {
      published: numberIn(printed), validation: numberIn(validation), accuracy: numberIn(accuracy),
      macro: numberIn(macro), parameters, elapsed: numberIn(elapsed[1]),
    };
    if (line === 509) {
      metrics.trainable = 0;
    } else {
      const epochs = notes.match(/stop at epoch (\d+).*accuracy at epoch (\d+)/);
      if (!epochs) throw new Error('Missing checkpoint epochs for ' + method);
      metrics.stop = numberIn(epochs[1]);
      metrics.best = numberIn(epochs[2]);
      const train = notes.match(/Trainable ([\d.,]+)([Mk]?) \/ [\d.]+M \(([\d.]+)%\)/);
      if (train) {
        const units = train[2] === 'M' ? 1 : train[2] === 'k' ? 1000 : 1000000;
        metrics.trainable = numberIn(train[1].replace(',', '')) / units;
        metrics.share = numberIn(train[3]);
      } else if (protocol === 'Full fine-tuning') {
        metrics.trainable = parameters;
      } else throw new Error('Missing trainable parameter count for ' + method);
    }
    const wrapped = notes.match(/(\d+) (?:MLP )?Linears wrapped/);
    if (wrapped) metrics.layers = numberIn(wrapped[1]);
    const frozen = notes.match(/frozen vision encoder ([\d.]+)M/);
    if (frozen) metrics.frozen = numberIn(frozen[1]);
    const value = method === 'DINOv3 linear' ? detail[2] : method === 'DINOv3 MLP' ? detail[1] : printed;
    return {
      source: 'arena', model, setting: protocol + ', balanced accuracy',
      score: percentage(value), params: numberIn(size[1] + 'e-3'), metrics,
    };
  }), 11);
}

export default {
  benchmark: 'oxford-flowers-102',
  url: 'https://arxiv.org/abs/2504.13181',
  feed,
  host: 'Meta',
  static: 'paper',
  sources,
  terms: 'The authors publish these results in the paper at https://arxiv.org/abs/2504.13181.',
  headline: 'The score is test classification accuracy as a percentage. OpenCLIP and Vision Classifier Arena use balanced accuracy, the mean recall across 102 classes. The training protocols differ.',
  aliases: {
    'SigLIP2-B/16': 'siglip2-b-16',
    'ViT-SO400M-14-SigLIP-384 (webli)': 'siglip-so400m-patch14-384',
    'ViT-L-14-336 (openai)': 'clip-vit-l-14-336',
    'ViT-L-14 (openai)': 'clip-vit-large-patch14',
    'ViT-B-32 (openai)': 'clip-vit-b-32',
  },
  stats: {
    encoder: { name: 'Image encoder parameters', unit: 'billions' },
    resolution: { name: 'Input resolution (pixels)', unit: 'count' },
    data: { name: 'Training examples', unit: 'billions' },
    published: { name: 'Balanced accuracy as printed in the summary table (0–1)', unit: 'score', better: 'higher' },
    parameters: { name: 'Total parameters', unit: 'millions' },
    flops: { name: 'Floating-point operations', unit: 'billions' },
    validation: { name: 'Validation balanced accuracy (0–1)', unit: 'score', better: 'higher' },
    accuracy: { name: 'Unweighted test accuracy over individual images (0–1)', unit: 'score', better: 'higher' },
    macro: { name: 'Test macro F1 (0–1)', unit: 'score', better: 'higher' },
    elapsed: { name: 'Approximate run time', unit: 'minutes' },
    stop: { name: 'Stopping epoch', unit: 'count' },
    best: { name: 'Epoch selected by validation balanced accuracy', unit: 'count' },
    trainable: { name: 'Trainable parameters', unit: 'millions' },
    share: { name: 'Trainable share of parameters', unit: '%' },
    layers: { name: 'Linear layers with adapters', unit: 'count' },
    frozen: { name: 'Frozen image encoder parameters', unit: 'millions' },
  },
  async fetch() {
    const t = await sourceTable(feed, '603745b50d2cd520031d');
    const meta = t.slice(2).flatMap(r => {
      if (!r[13] || r[13] === '-') return [];
      let model = r[0].replace(/ (?:† )?\S+ et al\. \(\d{4}[a-z]?\)$/, '').replace('PE{}_{core}', 'PE Core ');
      // Both models in the catalog are 256-pixel releases. This table uses 384 pixels.
      if (model === 'SigLIP2-g-opt' || model === 'SigLIP2-L/16') model += ' (' + r[2] + ' px)';
      return [{
        model,
        setting: 'Zero-shot, ' + r[2] + ' px',
        score: numberIn(r[13]),
        metrics: { encoder: numberIn(r[1].replace(/B$/, '')), resolution: numberIn(r[2]), data: numberIn(r[3].replace(/B$/, '')) },
      }];
    });
    return checked([...meta, ...await openClipResults(), ...await arenaResults()], 141);
  },
} satisfies Leaderboard;
