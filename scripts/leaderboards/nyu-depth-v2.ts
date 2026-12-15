// NYU Depth V2, metric monocular depth. RMSE is the NYU measure in the
// DINOv2 card. Keep the same column from the other teams' test results.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const raw = 'https://raw.githubusercontent.com/';
const web = 'https://github.com/';
const bts = raw + 'cleinc/bts/master/';
const feed = bts + 'README.md';
const tf = bts + 'tensorflow/README.md';
const depth = raw + 'LiheYoung/Depth-Anything/main/metric_depth/README.md';
const meta = raw + 'facebookresearch/dinov2/main/MODEL_CARD.md';
const zoo = 'zhyever/Monocular-Depth-Estimation-Toolbox';
const logRoot = raw + zoo + '/main/configs/';
const zooURL = web + zoo + '/blob/main/docs/model_zoo.md';
const keys = ['d1','d2','d3','absRel','sqRel','rmse','rmseLog','siLog','log10'];
const btsHeader = 'd1, d2, d3, AbsRel, SqRel, RMSE, RMSElog, SILog, log10';
function metrics(values:string[], order=keys) {
  if (order.length !== values.length || values.some(v => !/^\d+\.\d+$/.test(v))) throw new Error('NYU depth columns changed');
  const {rmse,...other} = Object.fromEntries(order.map((k,i) => [k,+values[i]]));
  if (!(rmse > 0) || !(other.d1 <= other.d2 && other.d2 <= other.d3 && other.d3 <= 1)) throw new Error('Invalid NYU test measures');
  return {score:rmse,metrics:other};
}

// Each entry is the final evaluation on nyu_test.txt in a released model's
// own log. Some logs use JSON, others the plain MMCV logger format.
const runs = [
  ['BTS ResNet-50','bts','bts_r50_nyu_24e','BTSHead','24 epochs'],
  ['AdaBins EfficientNetB5-AP','adabins','adabins_efnetb5ap_nyu_24e','AdabinsHead','24 epochs'],
  ['AdaBins ResNet-50','adabins','adabins_r50_nyu_24e','AdabinsHead','24 epochs'],
  ['DPT ViT-Base','dpt','dpt_vitb_nyu_24e','DPTHead','24 epochs, 8 V100s'],
  ['SimIPU R-50','simipu','kitti_nyu_24e','SimIPU_kitti_50e','KITTI pretraining (7,481), 24 epochs'],
  ['SimIPU R-50','simipu','waymo_nyu_24e','SimIPU_waymo_50e','Waymo pretraining (31,632), 24 epochs'],
  ['DepthFormer SwinT-w7-1k','depthformer','depthformer_swint_w7_nyu','DepthFormerSwin','38,400 iterations, 2 3090s'],
  ['DepthFormer SwinL-w7-22k','depthformer','depthformer_swinl_22k_w7_nyu','DepthFormerSwin','38,400 iterations, 8 V100s'],
];
async function releasedRun([model,folder,file,tag,setting]:string[]): Promise<LeaderboardRow> {
  const path = folder + '/resources/logs/' + file + '.txt';
  const log = await fetchText(logRoot + path);
  const final = log.trimEnd().split('\n').at(-1)!;
  const byIter = folder === 'depthformer';
  if (!log.includes("split='nyu_test.txt'") || !log.includes('flip=True') || !log.includes(tag) ||
      !log.includes(byIter ? 'max_iters=38400' : 'max_epochs=24') ||
      !(final.startsWith('{"mode": "val",') || /(?:Epoch|Iter)\(val\) \[/.test(final))) {
    throw new Error('Review NYU test log ' + file);
  }
  const fields = Object.fromEntries([...final.matchAll(/"?(a[123]|abs_rel|sq_rel|rmse|rmse_log|silog|log_10)"?: (\d+\.\d+)/g)].map(m => [m[1],m[2]]));
  const vals = ['a1','a2','a3','abs_rel','sq_rel','rmse','rmse_log','silog','log_10'].map(key => fields[key]);
  const date = final.match(/^(\d{4}-\d\d-\d\d) /)?.[1];
  return {model,setting:'Depth toolbox, horizontal flip, ' + setting,source:'toolbox',
    link:web + zoo + '/blob/main/configs/' + path, ...(date ? {date} : {}), ...metrics(vals)};
}

const board: Leaderboard = {
  benchmark:'nyu-depth-v2', feed, host:'BTS', url:web + 'cleinc/bts#nyu-depth-v2',
  terms:'The BTS developers publish their PyTorch and TensorFlow NYU Depth V2 test metrics in the public project READMEs.',
  headline:'Root mean squared error on the NYU Depth V2 test set. The sources specify their own depth heads, crops and training settings.',
  aliases:{'DINOv2 ViT-L/14':'dinov2','DINOv2 ViT-g/14':'dinov2-giant'},
  sources:{
    depth:{name:'Depth Anything',url:web + 'LiheYoung/Depth-Anything/tree/main/metric_depth#nyuv2',feed:depth,
      terms:'The authors publish their in-domain metric depth evaluation and ZoeDepth comparison in the project README.'},
    meta:{name:'Meta DINOv2',url:web + 'facebookresearch/dinov2/blob/main/MODEL_CARD.md#evaluation',feed:meta,
      terms:'Meta lists the NYU test RMSE in the Evaluation table in the DINOv2 model card.'},
    toolbox:{name:'Monocular Depth Estimation Toolbox',url:zooURL,feed:logRoot + 'bts/resources/logs/bts_r50_nyu_24e.txt',
      terms:'The model zoo links the training and final test logs for each released model in the public repository.'},
  },
  stats:{
    d1:{name:'δ1',unit:'score',better:'higher'},d2:{name:'δ2',unit:'score',better:'higher'},d3:{name:'δ3',unit:'score',better:'higher'},
    absRel:{name:'Absolute relative error',unit:'score',better:'lower'},
    sqRel:{name:'Squared relative error',unit:'score',better:'lower'},
    rmseLog:{name:'Log RMSE',unit:'score',better:'lower'},siLog:{name:'SILog',unit:'score',better:'lower'},
    log10:{name:'Log10 error',unit:'score',better:'lower'},
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const btsDoc = await fetchText(feed);
    const pytorch = markdownTables(btsDoc.split('### NYU Depth V2')[1] ?? '')[0];
    if (pytorch?.[0].slice(1,10).join(', ') !== btsHeader || pytorch[0][10] !== '#Params') throw new Error('Review BTS NYU columns');
    for (const r of pytorch.slice(1)) {
      if (r[0] === 'MobileNetV2' && r[1] === 'TBA') continue;
      if (!r[11]?.startsWith('bts_nyu_v2_pytorch_') || !/^\d+\.\d+M$/.test(r[10])) throw new Error('Review BTS weights');
      rows.push({model:'BTS ' + r[0],setting:'PyTorch',params:Number(r[10].slice(0,-1) + 'e-3'),...metrics(r.slice(1,10))});
    }
    if (rows.length !== 6) throw new Error('Review BTS PyTorch results');
    const tensorflow = (await fetchText(tf)).split('## Testing with [NYU Depth V2]')[1]?.split('### NYU Depvh')[0] ?? '';
    const args = await fetchText(bts + 'tensorflow/arguments_test_nyu.txt');
    if (!tensorflow.includes('Evaluating 654 files') || !tensorflow.includes('0 GT files missing') ||
        !args.includes('--encoder densenet161_bts') || !args.includes('--max_depth 10')) throw new Error('Changed BTS test');
    const tfResult = tensorflow.replace(/ +/g, ' ').split(btsHeader)[1]?.trim().split('\n')[0];
    rows.push({model:'BTS DenseNet161',setting:'TensorFlow, maximum depth 10 m',
      link:web + 'cleinc/bts/tree/master/tensorflow',...metrics(tfResult?.split(', ') ?? [])});
    const section = (await fetchText(depth)).split('#### NYUv2')[1]?.split('#### KITTI')[0];
    const da = markdownTables(section ?? '')[0];
    if (!da || da.length !== 3 || da[0].length !== 7 || !da[0][5].startsWith('RMSE') ||
        !da[0][4].startsWith('AbsRel') || !da[0][6].startsWith('log10')) throw new Error('Review NYUv2 depth comparison');
    for (const [name,...values] of da.slice(1)) {
      rows.push({model:name,source:'depth',setting:'In-domain metric depth' + (name === 'Depth Anything' ? ', ViT-L' : ''),
        ...metrics(values,['d1','d2','d3','absRel','rmse','log10'])});
    }
    const card = (await fetchText(meta)).replace(/<!--[\s\S]*?-->/g,'');
    const dino = tables(card).map(t => t.map(tr => tr.map(c => c.text))).find(t => t[0]?.[2] === 'NYU-Depth v2');
    if (!dino || dino[1][5] !== 'depth (RMSE)' || dino[2][3] !== 'linear 4 layers') throw new Error('Review DINOv2 Evaluation');
    for (const r of dino.slice(3)) {
      if (!r.length || r[5] === 'N/A') continue;
      const size = card.match(new RegExp(r[0].replace('/14','') + ' \\(([\\d.]+)([MB]) params\\)'));
      if (!size || r[1] !== ':x:' || !/^0\.\d+$/.test(r[5])) throw new Error('Review DINOv2 NYU row');
      rows.push({model:'DINOv2 ' + r[0],score:+r[5],source:'meta',params:Number(size[1] + (size[2] === 'M' ? 'e-3' : '')),
        setting:'No registers, linear head on 4 layers' + (r[0] === 'ViT-g/14' ? '' : ', distilled from ViT-g')});
    }
    if (rows.filter(r => r.source === 'meta').length !== 4) throw new Error('Incomplete NYU model tables');
    for (const run of runs) rows.push(await releasedRun(run));
    return rows;
  },
};
export default board;
