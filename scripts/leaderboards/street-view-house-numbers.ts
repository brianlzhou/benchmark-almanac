import type { BoardSource, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const terms = 'Public model cards give the authors’ reported SVHN test results and training hyperparameters.';
const models = ['resnet18_svhn', 'resnet34_svhn', 'resnet50_svhn', 'vgg16_bn_svhn',
  'vit_base_patch16_224_in21k_ft_svhn', 'densenet121_svhn'];
function card(name: string, id: string): BoardSource {
  const url = 'https://huggingface.co/' + id;
  return { name, url, feed: url + '/raw/main/README.md', terms };
}
const main = card('SVHN-V1-ResNet', 'Dawntasy/SVHN-V1-ResNet');
const sources = Object.fromEntries(models.map(m => [m, card('edadaltocg/' + m, 'edadaltocg/' + m)]));
function field(md: string, label: string, percent = true) {
  const value = md.split('**' + label + ':** ')[1]?.split(/\r?\n/)[0].trim();
  if (!value || !(percent ? /^\d+\.\d+%$/ : /^0\.\d+$/).test(value)) throw new Error('Missing SVHN ' + label);
  return parseFloat(value);
}
async function resnet(): Promise<LeaderboardRow> {
  const md = await fetchText(main.feed);
  const result = md.match(/train accuracy of (\d+\.\d+)% and a test accuracy of (\d+\.\d+)%/);
  if (!result || !md.includes('21M parameter ResNet') || !md.includes('**Architecture:** ResNet-34') ||
      !md.includes('**Epochs:** 15') || !md.includes('**Batch Size:** 128') || !md.includes('**Optimizer:** AdamW') ||
      !md.includes('**Learning Rate:** 0.001') || !md.includes('**Mean Grad Norm (Final):** ~0.005') ||
      !md.includes('license: mit')) throw new Error('SVHN-V1 release changed');
  return { model: main.name, score: Number(result[2]), params: 0.021, license: 'MIT',
    setting: 'Custom ResNet-34, 64 × 64, AdamW, learning rate 0.001, 15 epochs, batch 128',
    metrics: {
      train: +result[1], f1Macro: field(md, 'F1 Score (Macro)'), f1Micro: field(md, 'F1 Score (Micro)'),
      precisionMacro: field(md, 'Test Precision (Macro)'), precisionMicro: field(md, 'Test Precision (Micro)'),
      recallMacro: field(md, 'Test Recall (Macro)'), recallMicro: field(md, 'Test Recall (Micro)'),
      ece: field(md, 'ECE', false), mce: field(md, 'MCE', false), brier: field(md, 'Brier Score', false),
      entropy: field(md, 'Prediction Mean Entropy', false), confidence: field(md, 'Mean Confidence', false),
      auroc: field(md, 'AUROC (OVR)'), auprc: field(md, 'AUPRC (Macro)'), gradNorm: 0.005,
    } };
}
async function detectors(model: string): Promise<LeaderboardRow> {
  const md = await fetchText(sources[model].feed);
  const meta = md.match(/- type: accuracy\s+value: (0\.\d+)/);
  const test = md.match(/- \*\*Test Accuracy:\*\* (0\.\d+)/);
  const fields = Object.fromEntries(Array.from(md.matchAll(/^- \*\*(\w+)\*\*: \x60([^\x60]+)\x60/gm), m => [m[1], m[2]]));
  if (!meta || !test || meta[1] !== test[1] || fields.model !== model || fields.dataset !== 'svhn' ||
      fields.optimizer !== 'SGD' || !fields.lr || !fields.epochs || !fields.batch_size || !fields.seed || !fields.scheduler ||
      !md.includes('license: mit')) throw new Error('Unverified SVHN model ' + model);
  const correct = +test[1] * 26032;
  if (Math.abs(correct - Math.round(correct)) > 1e-6) throw new Error('Check SVHN test split');
  return { model, source: model, score: Number(test[1]) * 100, license: 'MIT',
    setting: 'SGD, learning rate ' + fields.lr + ', ' + fields.scheduler + ', ' + fields.epochs +
      ' epochs, batch ' + fields.batch_size + ', seed ' + fields.seed };
}

const board: Leaderboard = {
  benchmark: 'street-view-house-numbers', static: 'paper', host: 'Dawntasy', url: main.url, feed: main.feed, sources, terms,
  headline: 'SVHN test accuracy for single digit classification.',
  stats: {
    train: { name: 'Training accuracy', unit: '%' },
    f1Macro: { name: 'Macro F1', unit: '%', better: 'higher' },
    f1Micro: { name: 'Micro F1', unit: '%', better: 'higher' },
    precisionMacro: { name: 'Macro precision', unit: '%', better: 'higher' },
    precisionMicro: { name: 'Micro precision', unit: '%', better: 'higher' },
    recallMacro: { name: 'Macro recall', unit: '%', better: 'higher' },
    recallMicro: { name: 'Micro recall', unit: '%', better: 'higher' },
    ece: { name: 'Expected calibration error', unit: 'score', better: 'lower' },
    mce: { name: 'Maximum calibration error', unit: 'score', better: 'lower' },
    brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
    entropy: { name: 'Prediction mean entropy', unit: 'score' },
    confidence: { name: 'Mean confidence', unit: 'score' },
    auroc: { name: 'One-vs-rest AUROC', unit: '%', better: 'higher' },
    auprc: { name: 'Macro AUPRC', unit: '%', better: 'higher' },
    gradNorm: { name: 'Approximate final mean gradient norm', unit: 'score' },
  },
  async fetch() {
    const out = [await resnet()];
    for (const m of models) out.push(await detectors(m));
    return out;
  },
};
export default board;
