import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const raw = 'https://raw.githubusercontent.com/';
const ast = raw + 'YuanGongND/ast/';
const feed = ast + 'HEAD/README.md';
const logs = ast + 'master/egs/audioset/exp/';
const terms = 'The authors publish clip classification results in their public model repositories.';
function repo(name: string, path: string, section: string, file = 'README.md') {
  return { name, url: 'https://github.com/' + path + '#' + section, feed: raw + path + '/HEAD/' + file, terms };
}
const sources = {
  psla: repo('PSLA', 'YuanGongND/psla', 'audioset-recipe'),
  panns: repo('PANNs', 'qiuqiangkong/audioset_tagging_cnn', 'results', 'resources/mAP_table.png'),
  hts: repo('HTS-AT', 'RetroCirce/HTS-Audio-Transformer', 'classification-results-on-audioset-esc-50-and-speech-command-v2-map', 'fig/ac_result.png'),
  passt: repo('PaSST', 'kkoutini/PaSST', 'training-on-audioset'),
  mae: repo('AudioMAE', 'facebookresearch/AudioMAE', '5-inference'),
};
function pct(value: string) {
  if (!/^0?\.\d{3,}$/.test(value)) throw new Error('Invalid AudioSet fraction ' + value);
  const digits = value.split('.')[1];
  return Number(digits.slice(0, 2) + '.' + digits.slice(2));
}
function summary(text: string, size: number) {
  const rows = Array.from(text.matchAll(/^(Model \d+ \S+|Ensemble \d+ Models) mAP: (0\.\d+), AUC: (0\.\d+), d-prime: (\d+\.\d+)\s*$/gm));
  if (rows.length !== size + 1 || rows[size][1] !== 'Ensemble ' + size + ' Models' ||
      rows.slice(0, size).some((r, i) => !r[1].startsWith('Model ' + i + ' '))) throw new Error('Changed ensemble log');
  return rows.map(([, , map, auc, dPrime]) => ({ score: pct(map), metrics: { auc: +auc, dPrime: +dPrime } }));
}
async function astRows(): Promise<LeaderboardRow[]> {
  const md = await fetchText(feed);
  if (!md.includes('full AudioSet experiments') || !md.includes('16kHz') ||
      !md.includes('wa_result.csv') || !md.includes('[mAP, AUC, precision, recall, d-prime]') ||
      !md.includes('Full AudioSet, 10 tstride, 10 fstride, with Weight Averaging')) throw new Error('Changed AST recipe');
  const values = (await fetchText(ast + 'HEAD/egs/audioset/exp/test-full-f10-t10-pTrue-b12-lr1e-5/wa_result.csv')).trim().split(/\s+/).map(Number);
  if (values.length !== 5 || !values.every(Number.isFinite) || Math.round(values[0] * 1000) !== 459) throw new Error('Unknown AST checkpoint');
  const [map, auc, precision, recall, dPrime] = values;
  const model = 'Audio Spectrogram Transformer (AST)';
  const rows: LeaderboardRow[] = [{ model, setting: '16 kHz, stride 10 × 10, weight averaging',
    score: map * 100, metrics: { auc, precision, recall, dPrime } }];
  const read = async (which: string, size: number) => {
    const data = await fetchText(logs + 'ensemble_' + which + '.log');
    if (!data.includes('now process audioset') || !data.includes('number of classes is 527') ||
        !data.includes('ImageNet pretraining: True') || !data.includes('Ensemble Result Summary')) throw new Error('Wrong AST log');
    return summary(data.split('Ensemble Result Summary')[1], size);
  };
  const all = await read('m', 6);
  const same = await read('s', 3);
  if (JSON.stringify(all.slice(0, 3)) !== JSON.stringify(same.slice(0, 3))) throw new Error('Different AST checkpoints');
  for (const [i, stride] of [10, 10, 10, 12, 14, 16].entries()) {
    rows.push({ model, setting: '16 kHz, stride ' + stride + ' × ' + stride + ', no weight averaging' +
      (i < 3 ? ', model ' + (i + 1) : ''), ...all[i] });
  }
  rows.push({ model: 'AST ensemble', setting: '16 kHz, 3 models, stride 10 × 10', ...same[3] },
    { model: 'AST ensemble', setting: '16 kHz, 6 models, strides 10, 12, 14 and 16', ...all[6] });
  return rows;
}
async function pslaRows(): Promise<LeaderboardRow[]> {
  const md = await fetchText(sources.psla.feed);
  const blocks = md.split('## Audioset Recipe')[1]?.split('## Label Enhancement')[0].split('Ensemble Result Summary');
  if (blocks?.length !== 4 || !md.includes('EfficientNet B2 model with 4-headed attention with 13.6M parameters')) throw new Error('Missing PSLA results');
  const counts = [3, 5, 10];
  const logs = counts.map((count, i) => summary(blocks[i + 1], count));
  // The last dump swaps file names 0 and 1. Model numbers and all three results agree in all logs.
  for (const i of [0, 1]) {
    if (JSON.stringify(logs[i].slice(0, counts[i])) !== JSON.stringify(logs[2].slice(0, counts[i]))) throw new Error('PSLA model conflict');
  }
  const model = 'PSLA EfficientNet B2';
  const rows: LeaderboardRow[] = logs[2].slice(0, 10).map((r, i) => ({ model, source: 'psla', params: 0.0136,
    setting: '16 kHz, 4 attention heads, model ' + i, ...r }));
  for (const [i, count] of counts.entries()) {
    rows.push({ model: model + ' ensemble', source: 'psla', setting: '16 kHz, ' + count +
      [' models with different seeds', ' top models', ' models with different settings'][i], ...logs[i][count] });
  }
  const table = markdownTables(md).find(t => t[0][2] === 'AudioSet (Eval mAP)');
  for (const label of ['Weight Averaging Model', 'Ensemble (Single Run, All Checkpoints)']) {
    const r = table?.find(row => row[0] === label);
    if (!r) throw new Error('Missing PSLA checkpoint comparison');
    rows.push({ model: label.startsWith('Ensemble') ? model + ' ensemble' : model, source: 'psla',
      setting: '16 kHz, ' + label, score: pct(r[2]), ...(r[1] === '1' ? { params: 0.0136 } : {}) });
  }
  return rows;
}
// PANNs, mAP_table.png, the authors' models below the first rule. ResNet22 d-prime is printed as 0.270.
async function pannsRows(): Promise<LeaderboardRow[]> {
  const data: [string, number, number, number][] = [
    ['CNN6', 34.3, 0.965, 2.568], ['CNN10', 38, 0.971, 2.678], ['CNN14', 43.1, 0.973, 2.732],
    ['ResNet22', 43, 0.973, 0.270], ['ResNet38', 43.4, 0.974, 2.737], ['ResNet54', 42.9, 0.971, 2.675],
    ['MobileNetV1', 38.9, 0.970, 2.653], ['MobileNetV2', 38.3, 0.968, 2.624],
    ['DaiNet', 29.5, 0.958, 2.437], ['LeeNet', 26.6, 0.953, 2.371], ['LeeNet18', 33.6, 0.963, 2.525],
    ['Res1dNet30', 36.5, 0.958, 2.444], ['Res1dNet44', 35.5, 0.948, 2.295],
    ['Wavegram-CNN', 38.9, 0.968, 2.612], ['Wavegram-Logmel-CNN', 43.9, 0.973, 2.720],
  ];
  const rows = await checkedImageRows(sources.panns.feed, '85a196b117ee7d4b5afeebb2e64fc7ab6e48860f5d242d83da3d5f5b2f3f400a',
    data.map(([name, score, auc, dPrime]) => ({ model: 'PANNs ' + name, score, source: 'panns', metrics: { auc, dPrime } })));
  const md = await fetchText(raw + 'qiuqiangkong/audioset_tagging_cnn/HEAD/README.md');
  const later = md.match(/CHECKPOINT_PATH="Cnn14_16k_mAP=(0\.\d+)\.pth"\s+# Trained by a later code version/);
  if (!later || !md.includes('resources/mAP_table.png')) throw new Error('Changed PANNs checkpoints');
  rows.push({ model: 'PANNs CNN14', setting: '16 kHz, later code version', source: 'panns', score: pct(later[1]) });
  return rows;
}

async function passtRows(): Promise<LeaderboardRow[]> {
  const md = await fetchText(sources.passt.feed);
  const single = md.match(/pretrained PaSST on audioset with with mAP of [^\d]*(0\.\d+)/);
  const large = md.match(/A large ensemble giving .mAP=(\.\d+)/);
  const two = md.match(/An ensemble of 2 models with .stride=14. and .stride=16. giving .mAP=(\.\d+)/);
  if (!single || !two || !large || !md.includes('passt_s_swa_p16_128_ap476') ||
      !md.includes('s_patchout_t=40, s_patchout_f=4') || !md.includes('ensemble_s16_14') || !md.includes('ensemble_many')) {
    throw new Error('Missing PaSST evaluation');
  }
  // Skip the ap473 checkpoint. Its name and the README's example disagree.
  return [
    { model: 'PaSST-S', setting: 'passt_s_swa_p16_128_ap476, stride 10 × 10, patchout 40 × 4', score: pct(single[1]), source: 'passt' },
    { model: 'PaSST ensemble', setting: 'ensemble_many', score: pct(large[1]), source: 'passt' },
    { model: 'PaSST ensemble', setting: 'ensemble_s16_14, 2 models, strides 16 and 14', score: pct(two[1]), source: 'passt' },
  ];
}

const board: Leaderboard = {
  benchmark: 'audioset', static: 'paper', url: 'https://github.com/YuanGongND/ast#audioset-recipe',
  host: 'MIT AST', feed, terms, sources,
  headline: 'Mean average precision on AudioSet clip classification, as a percentage. The available evaluation clips vary with YouTube removals.',
  stats: {
    auc: { name: 'AUC', unit: 'score', better: 'higher' },
    dPrime: { name: 'd-prime', unit: 'score', better: 'higher', note: 'As printed, including 0.270 for PANNs ResNet22.' },
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    examples: { name: 'Test examples', unit: 'count' },
  },
  async fetch() {
    const rows = await astRows();
    rows.push(...await pslaRows(), ...await pannsRows());
    // HTS-AT's top panel, last row, single and ensemble. The rows above it are controls or previous work.
    rows.push(...await checkedImageRows(sources.hts.feed, '5a08883e2619def3359d34a215c03288d5fcaee3b7057aa51e9888d25740fd13', [
      { model: 'HTS-AT HCP', setting: 'Pretrained', source: 'hts', score: 47.1, params: 0.031 },
      { model: 'HTS-AT HCP ensemble', setting: 'Pretrained', source: 'hts', score: 48.7 },
    ]));
    rows.push(...await passtRows());
    const md = await fetchText(sources.mae.feed);
    const inference = md.split('### 5. Inference')[1];
    const result = inference?.match(/mAP: (0\.\d+)\s+\[[\d:.]+\] Accuracy of the network on the (\d+) test images/);
    if (!result || !inference.includes('mAP on AudioSet') || !md.includes('AudioSet-2M')) throw new Error('Wrong AudioMAE evaluation');
    rows.push({ model: 'AudioMAE', setting: 'Fine-tuned on AudioSet-2M, 100 epochs', score: pct(result[1]),
      metrics: { examples: Number(result[2]) }, source: 'mae' });
    return rows;
  },
};
export default board;
