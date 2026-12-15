// MMDetection, configs/pascal_voc/README.md, Results and Models, five box AP values. The configs inherit _base_/datasets/voc0712.py lines 56–92 (VOC2007 test, 11-point mAP). VOCMetric lines 47–51 default to IoU 0.5.
// Detectron2 MODEL_ZOO.md lines 772–817, R50-C4 VOC, box AP50. The introductory section describes timing on Big Basin V100s.
// Michaelis et al., Robust Detection Benchmark README, Evaluation details. TABLE.md lines 33–41 and 105–113 repeat the same three clean test AP50 results.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/open-mmlab/mmdetection/HEAD/configs/pascal_voc/README.md";
const sources = {
    detectron: { name: "Detectron2", url: "https://github.com/facebookresearch/detectron2/blob/main/MODEL_ZOO.md#cityscapes--pascal-voc-baselines", feed: "https://raw.githubusercontent.com/facebookresearch/detectron2/HEAD/MODEL_ZOO.md", terms: "Public Detectron2 model zoo, VOC baseline and timing results." },
    robust: { name: "Robust Detection Benchmark", url: "https://github.com/bethgelab/robust-detection-benchmark/blob/master/TABLE.md", feed: "https://raw.githubusercontent.com/bethgelab/robust-detection-benchmark/HEAD/TABLE.md", terms: "Public AP50 measurements on the original Pascal VOC 2007 test images, before corruption." },
  };

const board: Leaderboard = {
  benchmark: "pascal-voc-2007",
  url: "https://github.com/open-mmlab/mmdetection/blob/main/configs/pascal_voc/README.md#results-and-models",
  feed,
  host: "MMDetection",
  static: 'paper',
  terms: "The public model zoo gives numerical AP on the standard test set. All sources use the same public task. The importer reads the tables only.",
  headline: "Mean bounding-box average precision at 50% intersection over union on the PASCAL VOC 2007 test set. MMDetection and Detectron2 train on VOC 2007 and 2012 trainval.",
  stats: {
    memory: { name: "Training memory", unit: "gb", better: "lower" },
    trainTime: { name: "Training time per iteration", unit: "seconds", better: "lower" },
    inferenceTime: { name: "Inference time per image", unit: "seconds", better: "lower" },
    ap: { name: "Box AP over IoU thresholds", unit: "%", better: "higher" },
    corrupted: { name: "Pascal-C AP50", unit: "%", better: "higher" },
    relative: { name: "Pascal-C relative performance", unit: "%", better: "higher" },
  },
  sources,
  async fetch(): Promise<LeaderboardRow[]> {
    const [md,zoo,robust] = await Promise.all([feed, sources.detectron.feed, sources.robust.feed].map(url => fetchText(url)));
    const section = md.match(/## Results and Models([\s\S]+?)## Citation/)?.[1];
    if (!section || !/Architecture\s*\|\s*Backbone\s*\|\s*Style\s*\|\s*Lr schd\s*\|\s*Mem \(GB\)\s*\|\s*Inf time \(fps\)\s*\|\s*box AP\s*\|\s*Config/.test(section)) {
      throw Error('Missing Pascal VOC model zoo');
    }
    const number = (s: string) => {
      if (!/^\d+(?:\.\d+)?$/.test(s)) throw Error('Invalid VOC result');
      return Number(s);
    };
    const rows: LeaderboardRow[] = [];
    for (const line of section.trim().split('\n').slice(2)) {
      const [,arch,backbone,style,schedule,mem,speed,ap,config] = line.split('|').map(s => s.trim());
      const log = line.match(/\[log\]\((https:\/\/download\.openmmlab\.com\/[^)]+)\)/)?.[1];
      if (!arch || !backbone || !schedule || speed !== '-' || !log || !config?.endsWith('_voc0712.py)')) {
        throw Error('Unrecognized MMDetection configuration');
      }
      const fpn = config.includes('_fpn_') ? '-FPN' : '';
      const model = arch + ' (' + backbone + fpn + ')';
      const metrics = mem && mem !== '-' ? { memory: number(mem) } : undefined;
      rows.push({ model, score: number(ap), harness: 'MMDetection', setting: [style,schedule].filter(x => x !== '-').join(', '),
        link: log, metrics });
    }
    if (section.trim().split('\n').length !== 7) throw Error('Changed MMDetection VOC row count');

    const baseline = zoo.match(/### Cityscapes & Pascal VOC Baselines([\s\S]+?)<\/table>/)?.[1];
    if (!baseline?.includes('tested on VOC 2007 using 11-point interpolated AP') ||
        !baseline.includes('box<br/>AP50') || !baseline.includes('train_speed inference_speed mem box_AP box_AP50 mask_AP')) {
      throw Error('Changed Detectron2 protocol');
    }
    const voc = tables(baseline + '</table>')[0].filter(r => r[0].text.endsWith(', VOC'));
    if (voc.length !== 1 || voc[0][0].text !== 'R50-C4, VOC' || voc[0][7].text !== '142202221') throw Error('Changed VOC model');
    const [,train,infer,mem,ap,ap50,,,download] = voc[0];
    const log = download.html.match(/href="(https:\/\/dl\.fbaipublicfiles\.com\/[^"]+\/metrics\.json)"/)?.[1];
    if (!log) throw Error('Missing Detectron2 log');
    rows.push({ model: 'Faster R-CNN (R50-C4)', harness: 'Detectron2', source: 'detectron',
      setting: 'Model 142202221', score: number(ap50.text), link: log,
      metrics: { memory: number(mem.text), trainTime: number(train.text), inferenceTime: number(infer.text), ap: number(ap.text) } });

    // The two leaderboard tracks contain identical PASCAL outputs. Count each trained system once.
    const tracks = [...robust.matchAll(/### Pascal VOC\s+#### Object detection:\s+([\s\S]+?)\n\s*### Cityscapes/g)].map(m => m[1].trim());
    if (tracks.length !== 2 || tracks[0] !== tracks[1] || !/Model\s*\|\s*Backbone\s*\|\s*box AP50 clean/.test(tracks[0])) {
      throw Error('Recheck clean PASCAL AP50 across the two tracks');
    }
    for (const line of tracks[0].split('\n').slice(2)) {
      const [name,backbone,clean,corrupted,relative] = line.split('|').map(s => s.trim());
      if (!name || !backbone) throw Error('Invalid clean AP50 result');
      rows.push({ model: name + ' (' + backbone + ')', harness: 'Robust Detection Benchmark', source: 'robust',
        score: number(clean), metrics: { corrupted: number(corrupted), relative: number(relative) } });
    }
    if (rows.length !== 9) throw Error('Missing Pascal VOC 2007 row');
    return checkedRows(rows, 9, 'Pascal VOC 2007');
  },
};
export default board;
