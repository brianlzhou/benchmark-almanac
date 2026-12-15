// PASCAL-Context. Use the 459-class protocol for the score throughout.
// Keep the 59-class comparison and every defined class result from the release logs.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable, sourceTable } from '../lib/boards/doi-source-table.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://arxiv.org/html/2511.16719';
function release(name: string, repo: string, location: string, file = 'README.md') {
  return {
    name, url: 'https://github.com/' + repo + location,
    feed: 'https://raw.githubusercontent.com/' + repo + '/HEAD/' + file,
    terms: 'The ' + name + ' authors publish the evaluation results in their public GitHub repository.',
  };
}
const sources = {
  maft: release('MAFT', 'jiaosiyu1999/MAFT', '#pretrained-weights'),
  plus: release('MAFTP', 'jiaosiyu1999/MAFT-Plus', '#pretrained-weights'),
  adapter: release('Mask-Adapter', 'hustvl/MaskAdapter', '#models'),
  vitamin: release('ViTamin', 'Beckschen/ViTamin', '#readme'),
  mask: release('MaskCLIP++', 'HVision-NKU/MaskCLIPpp', '#maskclip-models'),
  ebseg: release('EBSeg', 'slonetime/EBSeg', '#inference-with-our-trained-model'),
  open: release('OpenSeg-R', 'Hanzy1996/OpenSeg-R', '#results'),
  eov: release('EOV-Seg', 'nhw649/EOV-Seg', '#model_zoo'),
  cog: release('CogOVIS', 'HunterJ-Lin/CogOVIS', '#results'),
  odise: release('ODISE', 'NVlabs/ODISE', '#model-zoo'),
  cat: release('CAT-Seg', 'cvlab-kaist/CAT-Seg', '#pretrained-models'),
  fc: release('FC-CLIP', 'bytedance/fc-clip', '#model-zoo'),
  sed: release('SED', 'xb534/SED', '#results'),
  sanB: release('SAN ViT-B/16', 'MendelXu/SAN', '/blob/HEAD/resources/san_vit_b_16.log', 'resources/san_vit_b_16.log'),
  sanL: release('SAN ViT-L/14', 'MendelXu/SAN', '/blob/HEAD/resources/san_vit_large_14.log', 'resources/san_vit_large_14.log'),
};
const percent = (name: string): BoardStat => ({ name, unit: '%', better: 'higher' });
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  pc59: percent('Mean IoU for 59 classes'),
  readme459: percent('PC-459 mean IoU in the checkpoint table'),
  readme59: percent('PC-59 mean IoU in the checkpoint table'),
  adapter459: percent('PC-459 mean IoU in the Mask-Adapter comparison'),
  adapter59: percent('PC-59 mean IoU in the Mask-Adapter comparison'),
  fps: { name: 'Semantic segmentation speed in frames per second', better: 'higher' },
  images: { name: 'Validation images', unit: 'count' },
  trainable: { name: 'Trainable parameters', unit: 'millions' },
};
const measures: Record<string, string> = {
  IoU: 'IoU', ACC: 'accuracy', BoundaryIoU: 'boundary IoU', 'min(IoU, B-Iou)': 'minimum of IoU and boundary IoU',
};

async function readme(source: 'odise' | 'cat' | 'sed' | 'fc', digest: string) {
  const md = await fetchText(sources[source].feed);
  // FC-CLIP omits the opening row tag for ResNet50. CAT-Seg and SED omit both header row tags.
  const html = md.replace(/<\/tr>\s*(?=<td\b)/gi, '</tr><tr>')
    .replace('<!-- TABLE HEADER -->', '<tr>').replace('<!-- TABLE BODY -->', '</tr>');
  const t = reviewedTable(tables(html).map(grid), digest);
  const withEncoder = t[0][1] === 'CLIP';
  const col = (n: number) => t[0].findIndex(h => h.includes('PC-' + n));
  const a = col(459), b = col(59);
  if (a < 0 || b < 0 || (!withEncoder && (t[1][a] !== 'mIoU' || t[1][b] !== 'mIoU'))) {
    throw new Error('Missing PASCAL-Context columns');
  }
  const rows: LeaderboardRow[] = t.slice(withEncoder ? 1 : 2).map(r => ({
    model: r[0], score: numberIn(r[a]), metrics: { pc59: numberIn(r[b]) }, source,
    ...(withEncoder ? { setting: 'CLIP ' + r[1] } : {}),
  }));
  if (source === 'odise') {
    const count = md.match(/Each model contains ([0-9.]+)M trainable parameters/);
    if (!count || !md.includes('CC BY-NC-SA 4.0 License')) throw new Error('ODISE checkpoint metadata changed');
    for (const r of rows) {
      r.metrics!.trainable = numberIn(count[1]);
      r.license = 'CC BY-NC-SA 4.0';
    }
  }
  return rows;
}

async function evaluation(url: string, digest: string, final: boolean) {
  const body = await fetchText(url);
  if (!createHash('sha256').update(body).digest('hex').startsWith(digest)) throw new Error('Revised PASCAL-Context log');
  const after = final ? body.split(/Saving checkpoint to [^\n]+\/model_final\.pth/)[1] : body;
  if (!after?.includes('Loaded 5104 images with semantic segmentation')) throw new Error('Incomplete evaluation');
  return after.split('\n');
}

function results(lines: string[], dataset: string, n: 459 | 59, boundary = true) {
  const at = lines.findIndex(l => l.includes('Evaluation results for ' + dataset + '_sem_seg_val in csv format:'));
  if (at < 1 || !lines[at + 2].endsWith('mIoU,fwIoU,mACC,pACC')) throw new Error('Missing ' + dataset + ' report');
  const cells = Array.from(lines[at - 1].matchAll(/'([^']+)': ([-+.\de]+|nan)/g));
  const prefix = 'pc' + n, label = 'PC-' + n + ' ';
  const metrics: Record<string, number> = {};
  for (const [, key, token] of cells) {
    if (token === 'nan') continue;
    const value = numberIn(token);
    if (value < 0 || value > 100) throw new Error('Invalid segmentation measure');
    const split = key.match(/^(IoU|ACC|BoundaryIoU|min\(IoU, B-Iou\))-(.+)$/);
    if (!split) {
      const name = ({ mIoU: 'mean IoU', fwIoU: 'frequency-weighted IoU', mACC: 'mean class accuracy',
        pACC: 'pixel accuracy' } as Record<string, string>)[key];
      if (!name) throw new Error('Unknown summary metric ' + key);
      const field = key === 'mIoU' ? prefix : prefix + '_' + key;
      if (key !== 'mIoU') stats[field] = percent(label + name);
      metrics[field] = value;
      continue;
    }
    // FC-CLIP lists prompt synonyms after the first class name. Keep different first labels separate.
    const name = split[2].split(',')[0];
    const measure = split[1] === 'min(IoU, B-Iou)' ? 'minIoU' : split[1];
    const field = [prefix, measure, name.replace(/[^a-z0-9]+/gi, '_')].join('_');
    if (field in metrics) throw new Error('Duplicate segmentation class');
    metrics[field] = value;
    if (measure === 'IoU') parts[field] = { name, group: label + 'class IoU' };
    else stats[field] = percent(label + name + ' ' + measures[split[1]]);
  }
  const summary = [metrics[prefix], ...['fwIoU', 'mACC', 'pACC'].map(k => metrics[prefix + '_' + k])];
  if (!lines[at + 3].endsWith(summary.map(x => x.toFixed(4)).join(',')) ||
      Object.keys(metrics).length !== (n === 459 ? 694 : boundary ? 240 : 122)) throw new Error('Incomplete ' + dataset + ' scores');
  return metrics;
}

function detailed(full: Record<string, number>, reduced: Record<string, number>): { score: number; metrics: Record<string, number> } {
  const { pc459: score, ...other } = full;
  return { score, metrics: { ...other, ...reduced, images: 5104 } };
}

// These releases publish the same 459- and 59-class columns in different orders.
async function moreCheckpoints(): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  const md = async (source: keyof typeof sources) => markdownTables(await fetchText(sources[source].feed));
  function add(source: keyof typeof sources, table: string[][], data: string[], model = data[0], setting?: string) {
    const full = table[0].indexOf('PC-459'), reduced = table[0].indexOf('PC-59');
    if (full < 0 || reduced < 0) throw new Error('Missing PASCAL-Context results for ' + source);
    const row: LeaderboardRow = {
      source, model, ...(setting ? { setting } : {}),
      score: numberIn(data[full]), metrics: { pc59: numberIn(data[reduced]) },
    };
    rows.push(row);
    return row;
  }

  const maft = reviewedTable(await md('maft'), '764e7d983d760f85827c');
  for (const line of maft.slice(1)) {
    const row = add('maft', maft, line);
    if (row.model !== 'MAFT-ViT-B') continue;
    const log = await evaluation(sources.maft.feed.replace('README.md', 'out/MAFT/log.txt'), 'af731d0dbeafd0d6a103', true);
    const values = detailed(results(log, 'pcontext_full', 459), results(log, 'pcontext', 59, false));
    if (Number(values.score.toFixed(2)) !== row.score || Number(values.metrics.pc59.toFixed(2)) !== row.metrics!.pc59) {
      throw new Error('MAFT checkpoint and table disagree');
    }
    row.metrics = { ...values.metrics, readme459: row.score, readme59: row.metrics!.pc59 };
    row.score = values.score;
  }

  const plus = await fetchText(sources.plus.feed);
  const adapted = await fetchText(sources.adapter.feed);
  const mt = reviewedTable(markdownTables(plus), '568b63cfb418697ab18c');
  const at = reviewedTable(markdownTables(adapted), 'f8af711223a8966cd479');
  // Both papers link the same two MAFTP weights. Retain the other reported
  // measurements on those systems. The added adapters are distinct models.
  for (const line of mt.slice(1)) {
    const ref = at.find(r => r[0] === line[0])!;
    const link = (body: string) => body.split('\n').find(s => s.trim().startsWith('|' + line[0] + '|'))
      ?.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
    if (!link(plus) || link(plus) !== link(adapted)) throw new Error('MAFTP checkpoints changed');
    const r = add('plus', mt, line, line[0], ref[1]);
    r.metrics!.adapter459 = numberIn(ref[4]);
    r.metrics!.adapter59 = numberIn(ref[5]);
  }
  for (const line of at.slice(1)) if (line[0].endsWith(' + Mask-Adapter')) add('adapter', at, line, line[0], line[1]);

  const vit = reviewedTable(await md('vitamin'), '50ac221bccb21a329f70');
  for (const line of vit.slice(1)) add('vitamin', vit, line, line[1] + ' (' + line[0] + ')');
  const mask = await md('mask');
  const mt1 = reviewedTable(mask, 'ce9068beca49544474f6');
  for (const line of mt1.slice(1)) {
    if (line[0].startsWith('Ours + ')) add('mask', mt1, line, line[0].replace('Ours', 'MaskCLIP++'), 'EVA02 CLIP-L-14, CLIP-V and CLIP-T fine-tuned on COCO Stuff');
  }
  const mt2 = reviewedTable(mask, 'e36f737105b0cbd06fd7');
  add('mask', mt2, mt2[1], 'MaskCLIP++ + MAFTP', mt2[1][0] + ', CLIP-V fine-tuned on COCO Stuff');
  const eb = reviewedTable(await md('ebseg'), '1e4916416f6c29530815');
  for (const line of eb.slice(1)) add('ebseg', eb, line);
  const open = reviewedTable(await md('open'), 'bbaf6650d116aa7180e2');
  for (const line of open.slice(1)) add('open', open, line, line[0], line[1]);

  const html = (await fetchText(sources.eov.feed)).replaceAll('<!-- TABLE HEADER -->', '<tr>').replaceAll('<!-- TABLE BODY -->', '</tr>');
  const eov = tables(html).map(grid);
  const semantic = reviewedTable(eov, '7a07549ab9a79743df5e');
  const configs = reviewedTable(eov, 'dca6f51a946962aac0c1');
  for (const line of semantic.slice(1)) {
    const row = add('eov', semantic, line, line[0], line[1]);
    row.metrics!.fps = numberIn(line[7]);
    const cfg = configs.find(r => r[0] === line[0] && r[1] === line[1]);
    if (!cfg || !cfg[8].endsWith('M')) throw new Error('Unknown EOV-Seg configuration');
    row.params = numberIn(cfg[8].slice(0, -1) + 'e-3');
  }
  const cog = await sourceTable(sources.cog.feed, 'fd8bd184f518b49589f4');
  rows.push({ model: cog[7][0], source: 'cog', setting: 'Training data ' + cog[7][1],
    score: numberIn(cog[7][5]), metrics: { pc59: numberIn(cog[6][5]) } });
  return rows;
}

export default {
  benchmark: 'pascal-context',
  url: 'https://arxiv.org/abs/2511.16719',
  feed,
  host: 'SAM 3 team',
  static: 'paper',
  terms: 'The authors publish the results in Table 33 of the SAM 3 paper.',
  headline: 'The score is mean intersection over union for PASCAL-Context with 459 classes. The 59-class protocol is separate. Training and inference settings differ across releases.',
  sources, stats, parts,
  async fetch() {
    const t = await sourceTable(feed, 'ac6c6436aca7d07376f9');
    const rows: LeaderboardRow[] = t.slice(3).map(r => ({
      model: r[0], score: numberIn(r[4]), metrics: { pc59: numberIn(r[3]) },
    }));
    rows.push(...await readme('odise', '72657a67b3614ef6759d'));
    rows.push(...await readme('cat', '8222b6cc6553efc5e631'));
    const fc = await readme('fc', '508c20fd935ac4b61ef8');
    // The initial release a8dc32c8 links the two test logs to its sole ConvNeXt-Large checkpoint.
    const folder = sources.fc.feed.replace('README.md', 'logs/testing/');
    const a = await evaluation(folder + 'pc-459.log', 'f95ebde31402b3dd7054', false);
    const b = await evaluation(folder + 'pc-59.log', '6bf435c66462a8dbe08d', false);
    const report = detailed(results(a, 'openvocab_pascal_ctx459', 459), results(b, 'openvocab_pascal_ctx59', 59));
    const large = fc.find(r => r.model === 'FC-CLIP (ConvNeXt-Large)');
    if (!large || large.score !== Number(report.score.toFixed(1)) ||
        large.metrics?.pc59 !== Number(report.metrics['pc59'].toFixed(1))) throw new Error('FC-CLIP table and logs disagree');
    large.metrics = { ...report.metrics, readme459: large.score, readme59: large.metrics.pc59 };
    large.score = report.score;
    rows.push(...fc, ...await readme('sed', '4ae58b6aff8649fd8053'));
    for (const [source, model, hash] of [['sanB', 'SAN-ViT-B/16', 'ac72a9256d87e471cac3'], ['sanL', 'SAN-ViT-L/14', '8bd3c491743f32497d67']] as const) {
      const log = await evaluation(sources[source].feed, hash, true);
      rows.push({ model, source, setting: 'Final checkpoint', ...detailed(results(log, 'pcontext_full', 459), results(log, 'pcontext', 59)) });
    }
    rows.push(...await moreCheckpoints());
    return checked(rows, 41);
  },
} satisfies Leaderboard;
