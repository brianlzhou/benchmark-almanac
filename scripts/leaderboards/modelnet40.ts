import type { BoardSource, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const raw = 'https://raw.githubusercontent.com/';
const terms = 'Model authors and implementation maintainers publish classification results in their public repositories.';
function repo(name: string, path: string, file = 'README.md'): BoardSource {
  return { name, url: 'https://github.com/' + path + (file === 'README.md' ? '' : '/blob/HEAD/' + file),
    feed: raw + path + '/HEAD/' + file, terms };
}
const sources = {
  next: repo('PointNeXt', 'guochengqian/PointNeXt', 'docs/modelzoo.md'),
  mlp: repo('PointMLP', 'ma-xu/pointMLP-pytorch'),
  paconv: repo('PAConv', 'CVMI-Lab/PAConv'),
  dgcnn: repo('DGCNN PyTorch', 'AnTao97/dgcnn.pytorch'),
  pointnet: repo('PointNet PyTorch', 'yanx27/Pointnet_Pointnet2_pytorch'),
  bert: repo('Point-BERT', 'lulutang0608/Point-BERT'),
  mae: repo('Point-MAE', 'Pang-Yatian/Point-MAE'),
  m2ae: repo('Point-M2AE', 'ZrrSkywalker/Point-M2AE'),
  i2p: repo('I2P-MAE', 'ZrrSkywalker/I2P-MAE'),
  act: repo('ACT', 'RunpeiDong/ACT', 'model_zoo/MODEL_ZOO.md'),
  recon: repo('ReCon', 'qizekun/ReCon'),
  shape: repo('ShapeLLM', 'qizekun/ShapeLLM'),
  gpt: repo('PointGPT', 'CGuangyan-BIT/PointGPT'),
};
type Key = keyof typeof sources;
const feed = raw + 'arthurdjn/pytorch-pointcloud/HEAD/docs/data/models.csv';
function number(s: string): number {
  if (!/^\d+(?:\.\d+)?%?$/.test(s)) throw new Error('Expected a ModelNet40 number, got ' + s);
  return parseFloat(s);
}
function table(md: string, match: string) {
  const matches = markdownTables(md).filter(t => t[0].join('|').includes(match));
  if (matches.length !== 1) throw new Error('Expected one table containing ' + match);
  return matches[0].slice(1);
}
async function libraryRows(): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  for (const r of parseCsv(await fetchText(feed))) {
    if (r.dataset !== 'modelnet40' || r.task !== 'classification' || !r.score) continue;
    const m = /^OA (\d+\.\d+) · mAcc (\d+\.\d+)$/.exec(r.metrics);
    if (!m || !r.checkpoint || r.metric !== 'OA' || r.pretrained !== 'true' || +m[1] !== number(r.score)) {
      throw new Error('Changed PyTorch PointCloud evaluation');
    }
    const metrics: Record<string, number> = { mAcc: +m[2] };
    if (r.reference) metrics.reference = number(r.reference);
    rows.push({ model: r.checkpoint, setting: 'PyTorch PointCloud, pretrained ' + r.architecture,
      score: number(r.score), metrics, params: number(r.params) / 1000, license: r.license });
  }
  if (!rows.length) throw new Error('ModelNet40 scores missing from PyTorch PointCloud');
  return rows;
}
async function published(key: Key): Promise<LeaderboardRow[]> {
  const md = await fetchText(sources[key].feed);
  const rows: LeaderboardRow[] = [];
  function add(model: string, setting: string, score: string, metrics?: Record<string, number>, params?: number) {
    rows.push({ model, source: key, setting, score: number(score), ...(metrics ? { metrics } : {}), ...(params ? { params } : {}) });
  }
  if (key === 'next') {
    const section = md.split('### ModelNet40 Classificaiton')[1];
    if (!section) throw new Error('Missing PointNeXt classification');
    for (const [name, , released, params, flops, rate] of table(section, 'OA/mAcc (our released)')) {
      const [oa, mean] = released.split(/\s*\/\s*/);
      const metrics: Record<string, number> = { mAcc: number(mean) };
      if (rate !== '-') metrics.throughput = number(rate);
      if (flops !== '-') metrics.gflops = number(flops.replace(/G$/, ''));
      add(name, 'PointNeXt training, released checkpoint', oa, metrics, params === '-' ? undefined : number(params.replace(/M$/, '')) / 1000);
    }
  }
  if (key === 'mlp') {
    const m = md.match(/On ModelNet40, fixed pointMLP achieves a result of \*\*(\d+\.\d+)% mAcc\*\* and \*\*(\d+\.\d+)% OA\*\* without voting/);
    if (m) add('PointMLP', 'Fixed release, no voting', m[2], { mAcc: +m[1] });
  }
  if (key === 'paconv') {
    const s = md.split('### Object Classification on ModelNet40')[1]?.split('###')[0];
    for (const [model, oa] of table(s ?? '', 'Method|OA')) add(model.replaceAll('_', ''), 'PAConv classification', oa);
  }
  if (key === 'dgcnn') {
    const s = md.split('ModelNet40 dataset').at(-1) ?? '';
    for (const [label, mean, oa] of table(s, 'Mean Class Acc|Overall Acc')) {
      if (label.startsWith('This repo (')) add('DGCNN', 'PyTorch, ' + label.slice(11, -1), oa, { mAcc: number(mean) });
    }
  }
  if (key === 'pointnet' && md.includes('# ModelNet40') && md.includes('1024 points')) {
    for (const [name, acc] of table(md, 'Model|Accuracy')) {
      const m = /^(.+) \(Pytorch (with(?:out)? normal)\)$/.exec(name);
      if (m) add(m[1], 'PyTorch, ' + m[2] + ' features', acc);
    }
  }
  if (key === 'bert' && md.includes('finetuned on ModelNet40')) {
    const sizes = [...md.matchAll(/^# (1024|4096|8192) points\s*$/gm)].map(x => x[1]);
    const all = table(md, 'Acc.|Acc. (vote)').filter(row => row[1] === 'ModelNet');
    if (sizes.join() !== '1024,4096,8192' || all.length !== sizes.length) throw new Error('Changed Point-BERT configs');
    for (const [i, r] of all.entries()) {
      add('Point-BERT Transformer', sizes[i] + ' points, no voting', r[2]);
      add('Point-BERT Transformer', sizes[i] + ' points, voting', r[3]);
    }
  }
  if (key === 'mae' || key === 'gpt' || key === 'act' || key === 'recon') {
    const labels = key === 'gpt' ? ['PointGPT-S', 'PointGPT-B', 'PointGPT-L'] : [sources[key].name];
    for (const model of labels) {
      const section = key === 'gpt' ? md.split('### ' + model + ' Models')[1]?.split('### ')[0] : md;
      // Preserve the ReCon training-shape marker before markdownTables removes emphasis marks.
      const t = markdownTables((section ?? '').replaceAll('ModelNet40*', 'ModelNet40 (train and test)')).filter(t => t[0][3]?.startsWith('Acc') && t.some(r => r[0] === 'Classification' && r[1].startsWith('ModelNet40')));
      if (t.length !== 1) throw new Error('No ModelNet40 classification table for ' + model);
      for (const [task, set, , acc] of t[0].slice(1)) {
        const match = /^ModelNet40(?:\((1k|8k)\))?$/.exec(set);
        if (!match) continue; // In particular, ReCon's starred zero-shot result includes training shapes.
        if (task === 'Classification') {
          add(model, 'Fine-tuned' + (match[1] ? ', ' + match[1] + ' points' : '') +
            (key === 'recon' ? ', best checkpoint from 8 seeds' : ''), acc);
        } else if (key === 'recon' && ['Zero-Shot', 'Linear SVM'].includes(task)) add(model, task, acc);
      }
    }
  }
  // These authors publish separate training logs and finer precision next to
  // the exact checkpoint. Parse the Markdown target before the table helper strips it.
  function releasedLog(heading: string, label: string) {
    const matches = md.split(/\r?\n/).filter(line => {
      const cols = line.trim().split('|').map(x => x.trim());
      return cols[1] === heading && (heading === 'Pre-training' ? cols[2] === 'ShapeNet' : cols[2]?.startsWith('[modelnet40.yaml]'));
    });
    if (matches.length !== 1) throw new Error('Ambiguous ModelNet40 log table');
    const target = matches[0].trim().replace(/\|$/, '').split('|').at(-1)?.trim() ?? '';
    const link = target.match(/^\[([^\]]+)\]\((https:\/\/drive\.google\.com\/[^\s)]+)\)$/);
    if (!link || link[1] !== label) throw new Error('Missing released ModelNet40 log');
    return link[2];
  }
  if (key === 'm2ae' && md.includes('on ModelNet40 dataset')) {
    const r = table(md, 'Linear SVM|Fine-tuning|Voting').find(row => row[0] === 'Point-M2AE');
    const pre = table(md, 'MN40 Acc.|OBJ-BG Acc.').find(row => row[0] === 'Pre-training' && row[1] === 'ShapeNet');
    const fine = table(md, 'Acc.|Vote|Ckpts').find(row => row[0] === 'Classification' && row[1] === 'modelnet40.yaml');
    if (!r || !pre || !fine || !md.includes('**Linear SVM** on ModelNet40')) throw new Error('Missing Point-M2AE results');
    const svmLog = releasedLog('Pre-training', 'log');
    const fineLog = releasedLog('Classification', 'modelnet40.log');
    for (const [i, mode] of ['Linear SVM', 'Fine-tuning', 'Voting'].entries()) {
      const releaseAccuracy = number([pre[3], fine[2], fine[3]][i]);
      if (+releaseAccuracy.toFixed(1) !== number(r[4 + i])) throw new Error('Point-M2AE release disagrees with its summary');
      add(r[0], mode, r[4 + i], { gflops: number(r[2]), releaseAccuracy }, number(r[1].replace(/M$/, '')) / 1000);
      rows[rows.length - 1].link = i === 0 ? svmLog : fineLog;
    }
  }
  if (key === 'i2p' && md.includes('on ModelNet40 with 1k points')) {
    const pre = table(md, 'MN40 Acc.|OBJ-BG Acc.').find(r => r[0] === 'Pre-training');
    if (pre) {
      if (pre[1] !== 'ShapeNet' || !md.includes('**Linear SVM** on ModelNet40')) throw new Error('Changed I2P-MAE protocol');
      add('I2P-MAE', 'Linear SVM', pre[3]);
      rows[rows.length - 1].link = releasedLog('Pre-training', 'log');
    }
    const r = table(md, 'Acc.|Vote|Ckpts').find(r => r[0] === 'Classification');
    if (r) {
      add('I2P-MAE', 'Fine-tuning, 1k points', r[2]);
      add('I2P-MAE', 'Fine-tuning, 1k points, voting', r[3]);
    }
  }
  if (key === 'shape') {
    for (const r of table(md, 'MN-40 1k|MN-40 8k')) {
      if (r[0] !== 'ReCon++') continue;
      add('ReCon++ ' + r[1], 'Classification, 1k points', r[5]);
      add('ReCon++ ' + r[1], 'Classification, 8k points', r[6]);
    }
  }
  const expected: Record<Key, number> = { next: 3, mlp: 1, paconv: 2, dgcnn: 2, pointnet: 5, bert: 6, mae: 2,
    m2ae: 3, i2p: 3, act: 1, recon: 4, shape: 4, gpt: 6 };
  if (rows.length !== expected[key]) throw new Error('Check classification rows for ' + key);
  return rows;
}
const board: Leaderboard = {
  benchmark: 'modelnet40', static: 'paper', host: 'PyTorch PointCloud',
  url: 'https://github.com/arthurdjn/pytorch-pointcloud/blob/HEAD/docs/data/models.csv',
  feed, terms, sources,
  headline: 'Overall classification accuracy on the 40-class ModelNet test set. Each implementation reports its own checkpoint and protocol.',
  stats: {
    mAcc: { name: 'Mean class accuracy', unit: '%', better: 'higher' },
    releaseAccuracy: { name: 'Release table accuracy', unit: '%', better: 'higher',
      note: 'The Point-M2AE release tables report the summary scores to two decimal places.' },
    reference: { name: 'Reference accuracy', unit: '%', better: 'higher', note: 'Earlier value cited for comparison by PyTorch PointCloud.' },
    gflops: { name: 'GFLOPs', unit: 'billions' },
    throughput: { name: 'Throughput (instances per second)', unit: 'score', better: 'higher', note: 'PointNeXt authors measured throughput with a Tesla V100 32 GB.' },
  },
  async fetch() {
    const rows = await libraryRows();
    for (const key of Object.keys(sources) as Key[]) rows.push(...await published(key));
    return rows;
  },
};
export default board;
