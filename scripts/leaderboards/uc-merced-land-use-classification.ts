// The studies evaluate all 21 UC Merced classes. Keep their reported top-1 accuracy and
// identify the training protocol. Do not substitute a perturbed test set or fusion ablation.
import { pausedBoard } from '../../src/lib/source-pauses.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pmcTable } from '../lib/boards/pub-clinical-tables.ts';
import { jatsTable, publishedNumber } from '../lib/boards/pub-jats.ts';

const feed = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13328564/fullTextXML';
const second = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13364384/fullTextXML';
const clean = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13586432/fullTextXML';
const remote = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13039757/fullTextXML';
const mdrcn = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11437181/';
const percent = (s: string) => publishedNumber(s.endsWith('%') ? s.slice(0, -1) : '', 100);
const board: Leaderboard = {
  benchmark: 'uc-merced-land-use-classification', static: 'paper', feed, url: 'https://www.nature.com/articles/s41598-026-49656-z#Tab11',
  terms: 'Scientific Reports, Frontiers in Artificial Intelligence and Sensors make these measurements available under their article licences via Europe PMC.',
  headline: 'Top-1 accuracy on all 21 classes. Settings distinguish the training splits and zero-shot runs. Studies with repeated trials report mean accuracy.',
  stats: {
    top3: { name: 'Top-3 accuracy', unit: '%', better: 'higher' },
    epochs: { name: 'Training epochs', unit: 'count' },
    trainImages: { name: 'Training images', unit: 'count' },
    validationImages: { name: 'Validation images', unit: 'count' },
    testImages: { name: 'Test images', unit: 'count' },
    parameters: { name: 'Parameters', unit: 'millions' },
    deviation: { name: 'Accuracy standard deviation', unit: '%', better: 'lower' },
    range: { name: 'Accuracy range', unit: '%', better: 'lower' },
    skew: { name: 'Skewness', unit: 'score' },
    shapiroW: { name: 'Shapiro–Wilk W', unit: 'score' },
    shapiroP: { name: 'Shapiro–Wilk p-value', unit: 'score' },
    lowerOutliers: { name: 'Lower fence outliers', unit: 'count' },
    upperOutliers: { name: 'Upper fence outliers', unit: 'count' },
    rate: { name: 'Learning rate', unit: 'score' },
    finalRate: { name: 'Final learning rate', unit: 'score' },
    iterations: { name: 'Training iterations', unit: 'count' },
    batch: { name: 'Batch size', unit: 'count' },
    bestStable: { name: 'Best stable accuracy', unit: '%', better: 'higher' },
    loss: { name: 'Loss', unit: 'score', better: 'lower' },
    latency: { name: 'Inference time', unit: 'ms', better: 'lower' },
    fps: { name: 'Frames per second', unit: 'count', better: 'higher' },
    cpu: { name: 'CPU memory in MB', unit: 'count', better: 'lower', note: 'Table 7 prints the raw counts. The accompanying text describes about 3.2 GB of CPU memory.' },
    gpu: { name: 'Peak GPU memory in MB', unit: 'count', better: 'lower' },
    flops: { name: 'Floating point operations', unit: 'billions' },
  },
  async fetch() {
    if (pausedBoard(board)) throw new Error('Automated reads paused pending permission');
    const [report, mobile] = await Promise.all([fetchText(feed), fetchText(second)]);
    const [, columns, ...all] = jatsTable(report, 'Tab11', 33, 11);
    const [hyperHeader, ...settings] = jatsTable(report, 'Tab9', 13, 5);
    const doc = text(report);
    if (columns.join('|') !== 'Model|Dataset|# Para|Mean|Range|SD|Skewness|Shapiro W|Shapiro p|LFO|UFO' ||
        hyperHeader.join('|') !== 'Model|Dataset|Learning Rate|Batch Size|Optimizer' ||
        !doc.includes('2,100 images divided into 21 classes') || !doc.includes('70%/10%/20% split') ||
        !doc.includes('100 seed replicates')) throw new Error('Changed UC Merced evaluation');
    const rows: LeaderboardRow[] = [];
    let init = '';
    for (const row of all) {
      const [model, dataset, params, mean, range, sd, skew, w, p, low, high] = row;
      if (model.includes('Weight Initialization')) {
        init = model.match(/^256x256x3 Pixel Images & (Random|Pretrained) Weight Initialization$/)?.[1] ?? '';
        continue;
      }
      if (dataset !== 'UC Merced') continue;
      const family = model.startsWith('ResNet') ? 'ResNet' : 'ViT (' + init + ' Weights)';
      const hyper = settings.find(r => r[0] === family && r[1] === dataset);
      if (!init || !params.endsWith('M') || !hyper || !/^-?\d+(?:\.\d+)?$/.test(skew)) throw new Error('Missing UC Merced metadata');
      const parameters = publishedNumber(params.slice(0, -1));
      rows.push({ model: model + ' (UC Merced)', trials: 100, params: parameters / 1000, score: percent(mean),
        setting: init + ' weights, 70% training, 10% validation, 20% test, ' + hyper[4],
        metrics: { parameters, range: percent(range), deviation: publishedNumber(sd, 100), skew: Number(skew),
          shapiroW: publishedNumber(w, 1), shapiroP: publishedNumber(p, 1), lowerOutliers: publishedNumber(low),
          upperOutliers: publishedNumber(high), rate: publishedNumber(hyper[2]), batch: publishedNumber(hyper[3]) } });
    }
    const [head, ...benchmarks] = jatsTable(mobile, 'sensors-26-04174-t007', 7, 8);
    const m = benchmarks.find(r => r[0] === 'UC Merced');
    const setting = jatsTable(mobile, 'sensors-26-04174-t001', 7, 5).find(r => r[0] === 'UC Merced');
    const size = text(mobile).match(/([\d.]+)M parameters and low computational complexity of ([\d.]+) GFLOPs/);
    const train = text(mobile).match(/batch size was set to (\d+) and the number of training iterations was set to (\d+)/);
    const lr = text(mobile).match(/learning rate was initialized at 1 × 10\s*−(\d+) and gradually decreased following a cosine function until it reached 1 × 10\s*−(\d+)/);
    if (!train || !lr || !text(mobile).includes('Adam optimizer') || !text(mobile).includes('peak GPU memory consumption stabilizes at 349 MB') ||
        !text(mobile).includes('CPU memory usage remains around 3.2 GB')) throw new Error('Changed MDC training or deployment protocol');
    if (rows.length !== 9 || !m || !size || head.join('|') !== 'Dataset|Accuracy|Loss|MA ± Std (%)|Infer-Time (ms)|FPS|CPU|GPU' ||
        setting?.[1] !== '21' || setting[4] !== '2100' || !text(mobile).includes('training-to-test ratio of 80%') ||
        !text(mobile).includes('MDC-MobileNetV3')) throw new Error('Changed UC Merced data or model');
    const [mean, sd] = m[3].split(' ± ');
    rows.push({ model: 'MDC-MobileNetV3', params: publishedNumber(size[1]) / 1000, score: publishedNumber(mean, 100),
      setting: '80% training, 20% test, Adam with cosine decay', link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13364384/#sensors-26-04174-t007',
      metrics: { bestStable: percent(m[1]), loss: publishedNumber(m[2]), deviation: publishedNumber(sd, 100),
        latency: publishedNumber(m[4]), fps: publishedNumber(m[5]), cpu: publishedNumber(m[6]), gpu: publishedNumber(m[7]),
        batch: publishedNumber(train[1]), iterations: publishedNumber(train[2]), rate: 10 ** -Number(lr[1]),
        finalRate: 10 ** -Number(lr[2]), parameters: publishedNumber(size[1]), flops: publishedNumber(size[2]) } });
    const [uav, satellite] = await Promise.all([fetchText(clean), fetchText(remote)]);
    const [splitHead, ...splits] = jatsTable(uav, 'T1', 11, 4);
    const [scoreHead, ...scores] = jatsTable(uav, 'T2', 4, 3);
    const [, ...summary] = jatsTable(uav, 'T10', 4, 5);
    const original = scores.find(x => x[0] === 'UC Merced');
    const sizes = splits.filter(r => r[0] === 'UC Merced');
    if (splitHead.join() !== 'Dataset,Split,Source,Images' || scoreHead.join() !== 'Dataset,Classes,Accuracy' ||
        sizes.map(s => s[1]).join() !== 'Train,Validation,Test' || sizes.some(s => s[2] !== 'Original') ||
        !original || original[1] !== '21' || !text(uav).includes('ViT-B/16') || !text(uav).includes('AdamW optimizer') ||
        !/1 × 10\s*−4 for UC Merced \(10 epochs\)/.test(text(uav))) throw new Error('Changed UC Merced clean test protocol');
    const [trainImages, validationImages, testImages] = sizes.map(r => publishedNumber(r[3].replace(',', '')));
    const stable = percent(summary.find(x => x[0] === 'UC Merced')?.[1] ?? '');
    if (trainImages + validationImages + testImages !== 2100 || stable !== publishedNumber(original[2], 1) * 100) {
      throw new Error('Inconsistent UC Merced clean test');
    }
    rows.push({ model: 'ViT-B/16 (Murugesan et al.)', score: stable, submitter: 'Murugesan et al.',
      setting: 'ImageNet initialization, AdamW with cosine annealing, 60% training, 20% validation, 20% clean test',
      metrics: { rate: 0.0001, epochs: 10, trainImages, validationImages, testImages },
      link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13586432/#T2' });
    const [datasets, levels, ...zeroShot] = jatsTable(satellite, 'Tab1', 13, 13);
    const paper = text(satellite);
    if (datasets.slice(5, 7).join() !== 'UC Merced,UC Merced' || levels.slice(5, 7).join() !== 'Acc@1,Acc@3' ||
        !paper.includes('UC Merced consists of 21 categories') || !paper.includes('SatAdapter is evaluated using a batch size of 32') ||
        !paper.includes('results under the zero-shot setting')) throw new Error('Changed SatAdapter evaluation');
    let encoder = '';
    for (const row of zeroShot) {
      if (row[0] === 'ResNet-50' || row[0] === 'ViT-B/16') { encoder = row[0]; continue; }
      const method = row[0].replace(/\s+\d+$/, '');
      const own = method === 'SatAdapter';
      if (!encoder || !['CLIP','CuPL','InMap','CALIP','SatAdapter'].includes(method)) throw new Error('Unknown zero-shot method');
      rows.push({ model: method + ' with ' + encoder, score: publishedNumber(row[5], 100),
        setting: own ? 'Zero-shot' : 'Zero-shot, comparison reported by Sun et al.',
        metrics: { top3: publishedNumber(row[6], 100), ...(own ? { batch: 32 } : {}) },
        link: 'https://www.nature.com/articles/s41598-026-39823-7#Tab1' });
    }
    const comparison = await fetchText(mdrcn);
    const dataset = pmcTable(comparison, 'Tab3', 5, 5)[1];
    const [methods, ...systems] = pmcTable(comparison, 'Tab4', 14, 4);
    const full = pmcTable(comparison, 'Tab9', 5, 4)[4];
    if (dataset.join() !== 'UCM,21,256 × 256,0.3,2100' ||
        methods.join() !== 'Method,Publication year,OA (50/50)(%),OA(80/20)(%)' ||
        systems[12][0] !== 'MDRCN(ours)' || full[1] !== 'Ours' || full.slice(2).join() !== systems[12].slice(2).join() ||
        !text(comparison).includes('experiments ten times') || !text(comparison).includes('batch size is set to 16') ||
        !text(comparison).includes('Adam optimiser')) throw new Error('Changed MDRCN evaluation');
    for (const s of systems) {
      const own = s[0] === 'MDRCN(ours)';
      const name = own ? 'MDRCN' : s[0].replace(/ \d+$/, '');
      for (const [col, ratio] of [[2, '50% training, 50% test'], [3, '80% training, 20% test']] as const) {
        if (s[col] === '–') continue;
        const [score, deviation] = s[col].split(' ± ').map(x => publishedNumber(x, 100));
        if (deviation === undefined) throw new Error('Missing UC Merced deviation');
        rows.push({ model: name + ' (UC Merced)', score, trials: 10,
          setting: ratio + (own ? ', ImageNet initialization and Adam' : ', comparison reported by Dai et al.'),
          metrics: { deviation, ...(own ? { batch: 16 } : {}) }, link: mdrcn + '#Tab4' });
      }
    }
    return checked(rows, 44);
  },
};
export default board;
