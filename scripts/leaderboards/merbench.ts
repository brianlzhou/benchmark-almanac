// Lian et al. Section V, within-corpus classification across all eight evaluations.
// Tables V, IX and X print a Mean. Tables XIV and XV print averages over all datasets.
// The single-dataset MER2023 benchmark in Section IV has a different scope.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

// A change in the published protocol can alter the meaning of unchanged scores.
function checkProtocol(html: string) {
  if (!html.includes('arXiv:2401.03429v3 [')) throw new Error('Changed paper edition');
  const anchors = [
    ['figure', 'S5.T4', '1033f081ee1e079954db536fdabf674398933ddeb1b7810b485a465a0bfd1955'],
    ['p', 'S5.SS1.p3.1', 'fad8089b9cc3c486c3e85b33f7b5a05c20b6e30d6f723c37297ccb7701077157'],
    ['p', 'S5.SS3.p3.1', '687d25aaaffaf2535146b8c0e0d7b9f32aa2497c5899eb50229d54dbce168015'],
    ['p', 'S5.SS7.p1.1', 'f88ebf20508de80624c3bdc59e990f6db7871476356d54ffc0db913193fae937'],
  ];
  for (const [tag, id, digest] of anchors) {
    const start = '<' + tag + ' id="' + id + '"';
    const close = '</' + tag + '>';
    const pos = html.indexOf(start);
    const end = html.indexOf(close, pos);
    if (
      pos < 0 ||
      end < 0 ||
      pos !== html.lastIndexOf(start) ||
      createHash('sha256')
        .update(html.slice(pos, end + close.length))
        .digest('hex') !== digest
    )
      throw new Error('Changed evaluation protocol at ' + id);
  }
}

const feed = 'https://arxiv.org/html/2401.03429';
const figures: Record<string, [string, string]> = {
  'S5.T5': ['355d0db7ca86c46cd6312f2e99cd769a3b3f163aa8bc5ffe7907ef07569fe738', 'f51ff86611ab792b2862'],
  'S5.T9': ['cb597d4287337ff13546253c65677b22786472ac56f7d945e06a58c8c0849db5', '3db784c7cc55f7769943'],
  'S5.T10': ['c79cf985f97a1e7fe928e8cae602049686c93b8e268a138a1b21ec8ecc42540f', '808e465d84eb4532e502'],
  'S5.T14': ['36b5a8cabf1e926fe29fa65538e60c9855e4fd5e213885df72e509501fe718cb', '73ef25f33a50fef8a1d3'],
  'S5.T15': ['b6edb6bde3bee6e388ad6ef995862b05d091ceb26dbd8d205b9d09745cb8574d', 'd8a0c74549fa0c3262d2'],
  'S5.T16': ['881a26ee9a7290da32e05e32c2bd06cc01ef0913dcc6e52bfd7ef181bdf78d76', '7eda12a51cbf3422bc89'],
  'S5.T17': ['fc0ba8ab429e0dc373cd0cd10dc1b7cc5409b292566b3a0a7c32aff108e02597', '30839e45ef207077a66e'],
  'Sx1.T18': ['16a4ea280daa6c9a5be82b7d64f052f0b8a890e25191f26d6c23ea4b110f9d40', '5c340997216881f1f643'],
};
function grids(html: string) {
  const result: Record<string, string[][]> = {};
  const regex = /<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>[\s\S]*?<\/figure>/gi;
  for (const [source] of html.matchAll(regex)) {
    const anchor = source.match(/^<figure\b[^>]*\bid="([^"]+)"/i)?.[1];
    if (!anchor || !Object.hasOwn(figures, anchor)) continue;
    const [hash, digest] = figures[anchor];
    if (result[anchor] || createHash('sha256').update(source).digest('hex') !== hash)
      throw new Error('Duplicate or changed MERBench figure ' + anchor);
    // Nested header tables wrap IEMOCAP class counts and complexity units.
    // Keep their text and remove just the inner layout tags after the raw hash check.
    let depth = 0;
    const clean = source.replace(/<\/?(?:table|thead|tbody|tfoot|tr|td|th)\b[^>]*>/gi, (tag) => {
      if (/^<table\b/i.test(tag)) depth++;
      const nested = depth > 1;
      if (/^<\/table\b/i.test(tag)) depth--;
      return nested ? ' ' : tag;
    });
    const tables = publishedTables(clean);
    if (depth || tables.length !== 1 || tables[0].anchor !== anchor || tables[0].digest !== digest)
      throw new Error('Changed MERBench grid ' + anchor);
    result[anchor] = tables[0].rows;
  }
  if (Object.keys(result).length !== Object.keys(figures).length) throw new Error('Missing MERBench table');
  return result;
}

const columns = [
  'mERMULTI',
  'cMUMOSI',
  'cMUMOSEI',
  'cHSIMS',
  'cHSIMSV2',
  'mELD',
  'iEMOCAPFourClass',
  'iEMOCAPSixClass',
];
const names = [
  'MER-MULTI',
  'CMU-MOSI',
  'CMU-MOSEI',
  'CH-SIMS',
  'CH-SIMS v2',
  'MELD',
  'IEMOCAP (four-class)',
  'IEMOCAP (six-class)',
];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  change: { name: 'Change from clean test (percentage points)', unit: 'score', better: 'higher' },
  mac: { name: 'Classifier multiply-accumulates', unit: 'billions', better: 'lower' },
  trainParams: { name: 'Trainable classifier parameters', unit: 'millions', better: 'lower' },
  trainingTime: { name: 'Classifier training time per sample', unit: 'ms', better: 'lower' },
};
for (const i of [1, 2, 3]) {
  stats['snr' + i] = { name: 'Mean WAF, test noise at ' + i * 5 + 'dB', unit: '%', better: 'higher' };
  stats['snr' + i + 'Delta'] = {
    name: 'Change from clean audio at ' + i * 5 + 'dB in points',
    unit: 'score',
    better: 'higher',
  };
}
columns.forEach((key, i) => {
  parts[key] = { name: names[i], group: 'Dataset', unit: '%', better: 'higher' };
  stats['dataset' + (i + 1) + 'Sd'] = { name: names[i] + ' (reported ±)', unit: '%' };
});
function result(row: string[]) {
  const metrics: Record<string, number> = {};
  columns.forEach((key, i) => {
    const pair = /^(\d+\.\d+) ± (\d+\.\d+)$/.exec(row[i + 1]);
    if (!pair) throw new Error('Missing dataset score or spread');
    metrics[key] = numberCell(pair[1]);
    metrics['dataset' + (i + 1) + 'Sd'] = numberCell(pair[2]);
  });
  return { score: numberCell(row[9]), metrics };
}
const board: Leaderboard = {
  benchmark: 'merbench',
  static: 'paper',
  url: feed + '#S5.T5',
  feed,
  terms: 'Lian et al., Tables V, IX, X and XIV–XVIII. See https://arxiv.org/abs/2401.03429 for the paper and license.',
  headline:
    'The authors report mean weighted average F-score (%) across eight MERBench evaluations. They use leave-one-session-out validation on IEMOCAP and the default splits elsewhere.',
  parts,
  stats,
  // Table XVIII gives both exact card identifiers. Keep the benchmark's published labels.
  aliases: {
    'openai/clip-vit-base-patch32': 'clip-vit-b-32',
    'CLIP-base': 'clip-vit-b-32',
    'DINOv2-large': 'dinov2',
    'CLIP-large': 'clip-vit-large-patch14',
    'Llama-2-13b-hf': 'llama-2-13b',
  },
  async fetch() {
    const html = await paperHtml(feed);
    checkProtocol(html);
    const t = grids(html);
    const features = t['S5.T5'],
      fusion = t['S5.T9'],
      top = t['S5.T10'],
      noise = t['S5.T14'],
      augment = t['S5.T15'];
    for (const table of [features, fusion, top]) {
      if (table[0].slice(1).join('|') !== [...names, 'Mean'].join('|')) throw new Error('MERBench header mismatch');
    }
    const cards = new Map<string, string>();
    for (const [name, , link] of t['Sx1.T18'].slice(1)) {
      if (link) cards.set(name, link.replace(/^huggingface\.co\//, ''));
    }
    // Disambiguate model families with the exact names in Table XVIII.
    // OPT-13B and OPT-1.3B collapse to one resolver key without the checkpoint.
    const useCheckpoint = new Set([
      'Vicuna-13B',
      'Whisper-large',
      'RoBERTa-large',
      'HUBERT-base',
      'HUBERT-large',
      'wav2vec 2.0-base',
      'wav2vec 2.0-large',
      'Baichuan-13B',
      'Sentence-BERT',
      'StableLM-7B',
      'MOSS-7B',
      'Llama2-13B',
    ]);
    function label(feature: string) {
      const id = cards.get(feature);
      if (feature === 'OPT-13B' && id === 'facebook/opt-13b') return feature + ' (' + id + ')';
      if (!useCheckpoint.has(feature)) return feature;
      const checkpoint = id?.split('/').at(-1);
      if (!checkpoint) throw new Error('Missing MERBench checkpoint ' + feature);
      return checkpoint;
    }
    const poolLabel = (feature: string) => cards.get(feature) ?? feature;
    const cleanRows = new Map<string, Record<string, number>>();
    const out: LeaderboardRow[] = [];
    const frozen = t['S5.T16'].filter((r) => r[1] === '×');
    const costs = t['S5.T17'].filter((r) => r[1] === '×');
    const ranks: string[][] = [];
    for (const [header, end] of [
      [1, 14],
      [14, 28],
      [28, 48],
    ]) {
      const group = features.slice(header + 1, end);
      ranks.push(group.map((r) => r[0]).reverse());
      for (const row of group) {
        const entry = result(row);
        const cost = costs.find((r) => r[0] === row[0]);
        if (cost) {
          const check = frozen.find((r) => r[0] === row[0]);
          if (check?.slice(2).join('|') !== row.slice(1, 9).join('|')) throw new Error('Unmatched classifier costs');
          entry.metrics.mac = numberCell(cost[2]);
          entry.metrics.trainParams = numberCell(cost[3]);
          entry.metrics.trainingTime = numberCell(cost[4]);
        }
        cleanRows.set(row[0], entry.metrics);
        const checkpoint = cards.get(row[0]);
        // Keep the nominal sizes from the printed labels. BLOOM's checkpoint
        // specifies a different precision from the abbreviated Table V label.
        const size = row[0] === 'BLOOM-7B' ? undefined : row[0].match(/-(\d+)B$/)?.[1];
        out.push({
          model: label(row[0]),
          setting:
            features[header][0].replace(' Modality', ' features, frozen') + (checkpoint ? ', ' + checkpoint : ''),
          ...(size ? { params: numberCell(size) } : {}),
          ...entry,
        });
      }
    }
    // Table X orders each modality by the published Table V ranking.
    // Table IX's high-performance Attention row is the same run as Top1.
    if (top[1].slice(1).join('|') !== fusion[22].slice(1).join('|')) throw new Error('Different Top1 scores');
    for (const [header, end] of [
      [1, 12],
      [12, 23],
    ]) {
      const pool =
        header === 1
          ? ['SENet-FER2013', 'wav2vec 2.0-base', 'DeBERTa-large']
          : ['CLIP-large', 'HUBERT-large', 'Baichuan-13B'];
      for (const row of fusion.slice(header + 1, end)) {
        const match = /^([♡♢]) (.+)$/.exec(row[0]);
        if (!match) throw new Error('Missing fusion type');
        const level = match[1] === '♡' ? 'Sequence-level' : 'Utterance-level';
        out.push({
          model: match[2],
          models: pool.map(poolLabel),
          setting: level + ' fusion, ' + fusion[header][0].toLowerCase() + ' (' + pool.join(', ') + ')',
          ...result(row),
        });
      }
    }
    for (const row of top.slice(2)) {
      const count = numberCell(row[0].replace(/^Top/, ''));
      out.push({
        model: 'Attention',
        models: ranks.flatMap((group) => group.slice(0, count)).map(poolLabel),
        setting: row[0] + ' per modality, utterance-level',
        ...result(row),
      });
    }
    // Clean baselines repeat Table V. The last row of XV repeats Whisper-large in XIV.
    for (const row of noise.slice(2)) {
      if (features.find((r) => r[0] === row[0])?.[9] !== row[4]) throw new Error('Different clean score');
      for (const index of [1, 2, 3]) {
        const pair = /^(\d+\.\d+) *\( ↓ (\d+\.\d+) \)$/.exec(row[index]);
        if (!pair) throw new Error('Missing reported noise change');
        if (row[0] === 'Whisper-large' && (augment[5][index] !== pair[1] || noise[1][index] !== augment[1][index]))
          throw new Error('Different Whisper-large control');
        // Keep the existing comparison fields on the clean run as well as the
        // separate full-suite settings printed in Tables XIV and XV.
        const control = cleanRows.get(row[0]);
        if (!control) throw new Error('Missing clean control');
        control['snr' + index] = numberCell(pair[1]);
        control['snr' + index + 'Delta'] = -numberCell(pair[2]);
        out.push({
          model: label(row[0]),
          setting: 'Acoustic, clean training, test SNR ' + noise[1][index],
          score: numberCell(pair[1]),
          metrics: { change: -numberCell(pair[2]) },
        });
      }
    }
    for (const row of augment.slice(2, 5)) {
      for (const index of [1, 2, 3]) {
        out.push({
          model: label('Whisper-large'),
          setting: 'Acoustic, training SNR ' + row[0] + ', test SNR ' + augment[1][index],
          score: numberCell(row[index]),
        });
      }
    }
    const unique = new Set(out.map((r) => JSON.stringify([r.model, r.harness, r.setting])));
    if (out.length !== 96 || unique.size !== out.length) throw new Error('Missing or repeated MERBench configuration');
    return out;
  },
};
export default board;
