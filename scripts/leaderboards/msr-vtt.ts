// Semantics-Assisted Video Captioning README lines 80–92, Comparison on MSR-VTT, C column. B-4, M, R and Overall are secondary.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/WingsBrokenAngel/Semantics-AssistedVideoCaptioning/HEAD/README.md';


function publication(name: string, repo: string) {
  return {
    name, url: 'https://github.com/' + repo, feed: 'https://raw.githubusercontent.com/' + repo + '/HEAD/README.md',
    terms: 'The ' + name + ' authors publish the MSR-VTT evaluation in a public GitHub README.',
  };
}
const sources = {
  plug: publication('mPLUG-2', 'X-PLUG/mPLUG-2'),
  swin: publication('SwinBERT', 'microsoft/SwinBERT'),
  rmn: publication('RMN', 'tgc1997/RMN'),
  rl: publication('CIDEnt-RL', 'ramakanth-pasunuru/video_captioning_rl'),
  rec: publication('RecNet reproduction', 'hobincar/RecNet'),
  salstm: publication('SA-LSTM reproduction', 'hobincar/SA-LSTM'),
  transformer: publication('Video Captioning Transformer', 'Kamino666/Video-Captioning-Transformer'),
  fudan: publication('Fudan-ILC', 'szq0214/MSR-VTT-Challenge'),
};

async function checkpointResults(): Promise<LeaderboardRow[]> {
  const result: LeaderboardRow[] = [];
  const read = async (source: keyof typeof sources, digest: string, bare = false) => {
    const text = await fetchText(sources[source].feed);
    // The RMN and Fudan-ILC tables omit the initial pipe.
    const md = bare ? text.split('\n').map(s => s.includes('|') && !s.trim().startsWith('|') ? '|' + s : s).join('\n') : text;
    return reviewedTable(markdownTables(md), digest);
  };
  function other(bleu4: string, meteor: string, rouge: string) {
    return { bleu4: numberIn(bleu4), meteor: numberIn(meteor), rouge: numberIn(rouge) };
  }
  const plugTables = markdownTables(await fetchText(sources.plug.feed));
  const plug = reviewedTable(plugTables, 'f4c3b1f15222e3ce6fd0');
  const sizes = reviewedTable(plugTables, 'ef1ef7893d83b3a67737');
  if (sizes[1][0] !== plug[1][0] || sizes[1][6] !== '0.9B') throw Error('Review mPLUG-2 checkpoint');
  result.push({ source: 'plug', model: plug[1][0], params: 0.9, setting: 'Fine-tuned for MSR-VTT captioning, ViT-L-14, 16 frames at 224 px', score: numberIn(plug[1][2]) });
  const release = await fetchText(sources.swin.feed);
  const grids = markdownTables(release);
  const best = reviewedTable(grids, 'dcb7ea2074d0d3f048e3')[2];
  const repeat = reviewedTable(grids, '7adc17c14a5e144ae585')[2];
  if (best[0] !== 'MSRVTT' || best.join('|') !== repeat.join('|') ||
      release.split('models/msrvtt-table1.zip').length !== 3) throw new Error('SwinBERT checkpoint changed');
  result.push({ source: 'swin', model: 'SwinBERT', score: numberIn(best[3]), setting: 'Table 1 checkpoint, single model, no CIDEr optimization',
    metrics: { validation: numberIn(best[2]) } });
  const rmn = await read('rmn', 'e56544e9bbce509c6b84', true);
  result.push({ source: 'rmn', model: 'RMN(H+L)', score: numberIn(rmn[4][2]), setting: 'Released model, beam size 2',
    metrics: other(rmn[1][2], rmn[2][2], rmn[3][2]) });
  // The release explicitly distinguishes its checkpoints from the EMNLP 2017 paper.
  const rl = await read('rl', '6b77ce3bd43abd9b94a7');
  for (const [model, score, bleu4, meteor, rouge] of rl.slice(1)) {
    result.push({ source: 'rl', model, score: numberIn(score), setting: 'Released ResNet-152 and ResNeXt-101 features, beam size 5',
      metrics: other(bleu4, meteor, rouge) });
  }
  const rec = await read('rec', 'eda6f068725827e87cf9');
  for (const [name, bleu4, score, meteor, rouge] of rec.slice(1)) {
    if (!name) continue;
    const setting = name.startsWith('(Ours)') ? 'RecNet reproduction, Inception-v4' : 'Original result cited in the RecNet comparison';
    result.push({ source: 'rec', model: name.replace(/^\(Ours\) /, ''), score: numberIn(score), setting, metrics: other(bleu4, meteor, rouge) });
  }
  const sa = await read('salstm', '674a5d86d99e45b099f3');
  if (sa[1].slice(3).join('|') !== rec[1].slice(1, 5).join('|')) throw new Error('SA-LSTM baseline changed');
  for (const [, encoder, data, bleu4, score, meteor, rouge] of sa.slice(3)) {
    result.push({ source: 'salstm', model: 'SA-LSTM', setting: encoder.replace(/ \[\d+\]$/, '') + ', ' + data,
      score: numberIn(score), trials: 5, metrics: other(bleu4, meteor, rouge) });
  }
  const [, , transformer] = await read('transformer', 'bc6d1ae7cfb98abb3d96');
  result.push({ source: 'transformer', model: 'Video Captioning Transformer', setting: 'CLIP features and SCE loss',
    score: numberIn(transformer[4]), metrics: other(transformer[1], transformer[2], transformer[3]) });
  const [, val, test] = await read('fudan', '0860a5c0c9a9fe9cb864', true);
  result.push({ source: 'fudan', model: 'Fudan-ILC', submitter: 'Fudan-ILC', setting: '2016 challenge, automatic M1 evaluation',
    score: numberIn(test[3]), metrics: {
      ...other(test[1], test[2], test[4]), validation: numberIn(val[3]), valBleu: numberIn(val[1]),
      valMeteor: numberIn(val[2]), valRouge: numberIn(val[4]),
    } });
  return result;
}

export default {
  benchmark: 'msr-vtt',
  url: 'https://github.com/WingsBrokenAngel/Semantics-AssistedVideoCaptioning#cm',
  feed,
  host: 'Semantics-Assisted Video Captioning, PyTorch reproduction and Microsoft GIT',
  terms: 'The authors post their paper results in a public GitHub README. The Mean Pooling reproduction comes from the video captioning models repository. Microsoft lists its fine-tuned checkpoints in the GIT README.',
  headline: 'The score is CIDEr for MSR-VTT video captioning on the scale printed in the source tables. The Semantics-Assisted comparison also reports a relative overall score.',
  sources,
  stats: {
    validation: { name: 'Validation CIDEr', unit: 'score', better: 'higher' },
    valBleu: { name: 'Validation BLEU-4', unit: 'score', better: 'higher' },
    valMeteor: { name: 'Validation METEOR', unit: 'score', better: 'higher' },
    valRouge: { name: 'Validation ROUGE-L', unit: 'score', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    overall: { name: 'Overall in the Semantics-Assisted comparison', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const main = reviewedTable(markdownTables(await fetchText(feed)), '349ff88b2deb92d47cc3');
    const url = 'https://raw.githubusercontent.com/nasib-ullah/video-captioning-models-in-Pytorch/HEAD/README.md';
    const reproduced = reviewedTable(markdownTables(await fetchText(url)), 'ce4c522e7201466081ec');
    const rows = main.slice(1).map(([name, bleu4, cider, meteor, rouge, overall]) => ({
      model: name === 'Our Model' ? 'Semantics-Assisted Video Captioning' : name,
      score: numberIn(cider),
      metrics: { bleu4: numberIn(bleu4), meteor: numberIn(meteor), rouge: numberIn(rouge), overall: numberIn(overall) },
    }));
    const extra = reproduced.slice(1).flatMap(([model, encoder, bleu4, meteor, rouge, cider]) => cider === '-' ? [] : [{
      model, setting: 'PyTorch reproduction with ' + encoder, score: numberIn(cider),
      link: 'https://github.com/nasib-ullah/video-captioning-models-in-Pytorch#quantitative-results',
      metrics: { bleu4: numberIn(bleu4), meteor: numberIn(meteor), rouge: numberIn(rouge) },
    }]);
    const git = reviewedTable(markdownTables(await fetchText('https://raw.githubusercontent.com/microsoft/GenerativeImage2Text/HEAD/README.md')), '2235d86d3a2fc3418b52');
    const microsoft = git.filter(([name]) => name.endsWith('_MSRVTT')).map(([model, setting, metric]) => ({
      model, setting, score: numberIn(metric.replace(/^test\/CIDEr: /, '')),
      link: 'https://github.com/microsoft/GenerativeImage2Text#inference',
    }));
    return checked([...rows, ...extra, ...microsoft, ...await checkpointResults()], 34);
  },
} satisfies Leaderboard;
