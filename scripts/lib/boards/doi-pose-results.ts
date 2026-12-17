// Released checkpoints and comparison tables for the standard 3DPW test split.
// Each input is checked separately. A table cannot silently switch datasets,
// include an ablation or exchange MPJPE and PA-MPJPE.
import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchBytes, fetchText } from '../util.ts';
import { tables } from '../html.ts';
import { grid } from './arxiv-span-tables.ts';
import { markdownTables } from './github-markdown.ts';
import { numberIn, reviewedTable } from './doi-source-table.ts';

function release(name: string, repo: string, file = 'README.md') {
  return {
    name,
    url: 'https://github.com/' + repo + (file === 'README.md' ? '' : '/blob/HEAD/' + file),
    feed: 'https://raw.githubusercontent.com/' + repo + '/HEAD/' + file,
    terms: 'The authors publish their 3DPW results in the public ' + name + ' repository.',
  };
}

function mmhuman3d(config: string) {
  return release('MMHuman3D (' + config + ')', 'open-mmlab/mmhuman3d', 'configs/' + config + '/README.md');
}

export const poseSources = {
  hand: release('Hand4Whole', 'mks0601/Hand4Whole_RELEASE', 'assets/3DPW.PNG'),
  pose: release('Pose2Mesh', 'hongsukchoi/Pose2Mesh_RELEASE', 'asset/tab.png'),
  i2l: release('I2L-MeshNet', 'mks0601/I2L-MeshNet_RELEASE'),
  maed: release('MAED', 'ziniuwan/maed'),
  meva: release('MEVA', 'ZhengyiLuo/MEVA'),
  vibe: release('VIBE', 'mkocabas/VIBE', 'doc/eval.md'),
  token: release('TokenHMR', 'saidwivedi/TokenHMR'),
  gem: release('GEM-X', 'NVlabs/GEM-X'),
  dyna: release('DynaBOA', 'syguan96/DynaBOA'),
  spec: release('SPEC', 'mkocabas/SPEC'),
  pers: release('PersPose', 'KenAdamsJoseph/PersPose'),
  zolly: release('Zolly', 'MotrixLab/Zolly'),
  clue: release('CLUE', 'vita-epfl/CLUE'),
  cadence: release('CADENCE', 'keniel123/cadence'),
  csa: release('CSA', 'bodymapper/csa'),
  bin: release('BinParam', 'MEXHLab/BinParam'),
  hybrik: release('HybrIK', 'jeffffffli/HybrIK'),
  fast: release('FastMETRO', 'kaist-ami/FastMETRO'),
  mps: release('MPS-Net', 'MPS-Net/MPS-Net_release'),
  marker: release('VirtualMarker', 'ShirleyMaxx/VirtualMarker'),
  hulk: release('Hulk', 'OpenGVLab/Hulk'),
  smpler: release('SMPLer', 'xuxy09/SMPLer'),
  point: release('PointHMR', 'DCVL-3D/PointHMR_release'),
  sat: release('SAT-HMR', 'ChiSu001/SAT-HMR'),
  int: release('INT', 'yangsenius/INT_HMR_Model'),
  gator: release('GATOR', 'kasvii/GATOR'),
  hmr: release('HMR Benchmarks', 'MotrixLab/hmr-benchmarks', 'configs/combine/README.md'),
  mmhmr: mmhuman3d('hmr'),
  mmpare: mmhuman3d('pare'),
  mmspin: mmhuman3d('spin'),
  mmvibe: mmhuman3d('vibe'),
  mmhybrik: mmhuman3d('hybrik'),
  mmexpose: mmhuman3d('expose'),
  examiner: release('PoseExaminer', 'qihao067/PoseExaminer'),
};
type Source = keyof typeof poseSources;
type Stats = Record<string, number>;

const error = (name: string) => ({ name, unit: 'score', better: 'lower' as const });
export const poseStats = {
  mpjpe: error('Mean joint position error (mm)'),
  pve: error('Mean vertex error (mm)'),
  alignedPve: error('Aligned vertex error (mm)'),
  worldMpjpe: error('World joint position error (mm)'),
  worldPve: error('World vertex error (mm)'),
  accel: error('Acceleration (mm/frame²)'),
  accelError: error('Acceleration error (mm/frame²)'),
  inputPa: error('Per-frame input PA-MPJPE (mm)'),
  inputAccelError: error('Per-frame input acceleration error (mm/frame²)'),
  trainingImages: { name: 'Training images', unit: 'millions' },
  parameters: { name: 'Parameters', unit: 'millions' },
};

async function markdown(source: Source, digest: string): Promise<string[][]> {
  return reviewedTable(markdownTables(await fetchText(poseSources[source].feed)), digest);
}

async function image(source: Source, sha: string) {
  const bytes = new Uint8Array(await fetchBytes(poseSources[source].feed));
  if (createHash('sha256').update(bytes).digest('hex') !== sha) throw new Error('Changed 3DPW image ' + source);
}

// The release notes for these checkpoints publish terminal output instead of a table.
const releaseLogs = {
  i2l: '9bf60c9d103d0f12becbc5fe6d8584e4dc72e470feb91c2a21539682983773d2',
  vibe: '0db97429257ea513d3f23fdc1bb05edad243779fa617334d41466cbda77c90f5',
  mps: 'f469d4c76209723401559e56a5026c9fb61a53feff55a48c8d9bd0cacb3b0e23',
  sat: 'd314d9488ca39dcc9ebdea800d673fcc57b900699eea9cbe5cd60d447625f28d',
};
async function log(source: keyof typeof releaseLogs, pattern: RegExp, count: number) {
  const raw = await fetchText(poseSources[source].feed);
  if (createHash('sha256').update(raw).digest('hex') !== releaseLogs[source]) throw new Error('Changed 3DPW log ' + source);
  const lines = [...raw.replace(/\r/g, '').matchAll(pattern)];
  if (lines.length !== 1 || lines[0].length !== count + 1) throw new Error('Changed 3DPW output ' + source);
  return lines[0].slice(1).map(numberIn);
}

function mm(cell: string) {
  return numberIn(cell.replace(/(?:👍| mm)$/, ''));
}

export async function checkpointResults(): Promise<LeaderboardRow[]> {
  const rows: LeaderboardRow[] = [];
  function add(source: Source, model: string, setting: string, score: number, metrics?: Stats) {
    const row: LeaderboardRow = { source, model, setting, score };
    if (metrics) row.metrics = metrics;
    if (metrics?.parameters) row.params = numberIn(metrics.parameters + 'e-3');
    rows.push(row);
  }

  // Hand4Whole Table 6 and Pose2Mesh Table 8 are images. Read shared methods
  // only once. The latter supplies vertex errors and a separate AMASS run.
  await image('hand', 'e78add365932288f01ff1c84ade7aa3318b56e6758d1fe792d6c1a2ea5114e6a');
  await image('pose', '28c36e0c1335c76e3b2bc15f4e9baee9c66964dafed086c0b6b718b6cc9bf0bf');
  const maed = await markdown('maed', '9507fbc81bf966e53f10');
  const noTraining = 'Without 3DPW training data';
  const training = 'With 3DPW training data';
  add('maed', 'HMR', noTraining, mm(maed[1][1]), { mpjpe: mm(maed[1][2]), accel: mm(maed[1][4]) });
  add('maed', 'SPIN', noTraining, mm(maed[2][1]), { mpjpe: mm(maed[2][2]), pve: mm(maed[2][3]), accel: mm(maed[2][4]) });
  add('pose', 'Pose2Mesh', 'Body-only method', 58.3, { mpjpe: 88.9, pve: 106.3 });

  // The corrected I2L-MeshNet test output gives two decimal places.
  const [lixel, lixelPa, param, paramPa] = await log('i2l',
    /#### 3DPW dataset\n[^#]*?snapshot_7\.pth\.tar[^#]*?MPJPE from lixel mesh: ([\d.]+) mm\nPA MPJPE from lixel mesh: ([\d.]+) mm\nMPJPE from param mesh: ([\d.]+) mm\nPA MPJPE from param mesh: ([\d.]+) mm/g, 4);
  add('i2l', 'I2L-MeshNet', 'Lixel mesh, epoch 7', lixelPa, { mpjpe: lixel });
  add('hand', 'ROMP', 'Body-only method', 54.9, { mpjpe: 91.3 });
  add('hand', 'ExPose', 'Whole-body method', 60.7, { mpjpe: 93.4 });
  add('hand', 'FrankMocap', 'Whole-body method', 61.9);
  add('hand', 'PIXIE', 'Whole-body method', 61.3);
  add('hand', 'Hand4Whole', 'Whole-body method', 54.4, { mpjpe: 86.6 });
  add('pose', 'Kanazawa et al.', 'Pose2Mesh Table 8, reference 28', 72.6);
  add('pose', 'GraphCMR', 'Pose2Mesh Table 8, reference 32', 70.2);
  add('pose', 'Arnab et al.', 'Pose2Mesh Table 8, reference 4', 72.2);
  add('pose', 'Pose2Mesh', 'With synthetic AMASS data', 56.3, { mpjpe: 89.5, pve: 105.3 });
  add('i2l', 'I2L-MeshNet', 'SMPL regression, epoch 7', paramPa, { mpjpe: param });
  add('maed', 'MEVA', training + ', MAED comparison', mm(maed[3][1]), { mpjpe: mm(maed[3][2]), accel: mm(maed[3][4]) });
  for (const [idx, setting] of [[6, noTraining], [7, training]] as const) {
    const [, pa, joints, vertices, acceleration] = maed[idx];
    add('maed', 'MAED', setting, mm(pa), { mpjpe: mm(joints), pve: mm(vertices), accel: mm(acceleration) });
  }
  const meva = await markdown('meva', '3b639417062698e93843');
  add('meva', meva[2][0], 'Video', mm(meva[2][1]));
  add('meva', meva[4][0], 'Updated VAE and overlapping temporal windows', mm(meva[4][1]));
  // The VIBE authors withdrew the with-3DPW result. Keep only their released
  // without-3DPW evaluation, at its full precision.
  const [vj, va, vv, acceleration, accelError] = await log('vibe',
    /vibe_model_wo_3dpw\.pth\.tar'\n\.\.\.Evaluating on 3DPW test set\.\.\.\nMPJPE: ([\d.]+), PA-MPJPE: ([\d.]+), PVE: ([\d.]+), ACCEL: ([\d.]+), ACCEL_ERR: ([\d.]+)/g, 5);
  add('vibe', 'VIBE', noTraining, va, { mpjpe: vj, pve: vv, accel: acceleration, accelError });

  // The last two model records share one HTML row because a closing tag
  // is missing. Separate them at the end of the twelfth cell.
  const token = reviewedTable(tables(await fetchText(poseSources.token.feed)).map(grid), 'c7d83adda731e77b9f69');
  for (const r of [token[2], token[3], token[4].slice(0, 12), token[4].slice(12)]) {
    const setting = [r[1], r[2], r[3] === 'Yes' ? 'TALS' : 'No TALS'].join(', ');
    add('token', r[0].replace(/ #$/, ''), setting, mm(r[6]), { mpjpe: mm(r[5]), pve: mm(r[4]) });
  }
  const gem = (await markdown('gem', 'd14d43f0308aae584472'))[1];
  add('gem', 'GEM-pose', 'Single frame, body_s240000.ckpt', mm(gem[2]), { mpjpe: mm(gem[1]), pve: mm(gem[3]) });

  const dyna = await markdown('dyna', 'b1132bc42b72b945de4f');
  // Mesh Graphormer is also in SMPLer with a parameter count. SPIN's PVE
  // conflicts with the figures in MAED and Pose2Mesh, which agree.
  for (const r of [dyna[2], dyna[4]]) {
    const setting = r === dyna[4] ? 'Human3.6M, online adaptation, ' : 'DynaBOA comparison, ';
    add('dyna', r[0].replace(' (Ours)', ''), setting + r[1], mm(r[2]), { mpjpe: mm(r[3]), pve: mm(r[4]) });
  }
  const spec = (await markdown('spec', '398f107ae1ff0e1833b4'))[3];
  add('spec', 'SPEC', '3dpw-test-cam', mm(spec[2]), { worldMpjpe: mm(spec[1]), worldPve: mm(spec[3]) });
  const pers = (await markdown('pers', '78f65227d033d270c512'))[1];
  add('pers', 'PersPose', '3DPW checkpoint, 16 epochs', mm(pers[1]), { mpjpe: mm(pers[2]), pve: mm(pers[3]) });
  for (const [name, pa, joints, vertices] of (await markdown('zolly', 'c81768e823e289f4eed5')).slice(1)) {
    add('zolly', name.split(/[ (]/)[0], name.endsWith('(ft)') ? 'Retrained, fine-tuned' : 'Retrained',
      mm(pa), { mpjpe: mm(joints), pve: mm(vertices) });
  }
  for (const [model, size, uncertainty, errors] of (await markdown('clue', 'e28071cfb28e2042b73d')).slice(1)) {
    const [mpjpe, pa, pve, alignedPve] = errors.split(' / ').map(mm);
    const label = model === 'SAM 3D Body' ? model + ' (backbone unspecified)' : model;
    add('clue', label, 'CLUE protocol, ' + (uncertainty === '✓' ? 'with' : 'without') + ' per-vertex uncertainty',
      pa, { mpjpe, pve, alignedPve, trainingImages: numberIn(size.replace(/M$/, '')) });
  }
  const cadence = await markdown('cadence', '57146334da5582b5cd9e');
  add('cadence', 'CADENCE', 'Temporal refiner, frame-weighted', mm(cadence[1][2]), {
    accelError: mm(cadence[2][2]), inputPa: mm(cadence[1][1]), inputAccelError: mm(cadence[2][1]),
  });
  for (const [name, joints, pa, vertices] of (await markdown('csa', '22aa7461cd8d46bc3f13')).slice(1)) {
    const condition = name.endsWith('adapt') ? 'With adaptation' : name.includes('wo.') ? noTraining : training;
    add('csa', 'CSA', condition, mm(pa), { mpjpe: mm(joints), pve: mm(vertices) });
  }
  const bin = (await markdown('bin', '4a9d36c45b4e34989cf8'))[1];
  add('bin', 'BinParam(RBONN)', 'PyMAF ResNet-50, released best checkpoint', mm(bin[3]), { mpjpe: mm(bin[2]), pve: mm(bin[1]) });

  for (const [backbone, data, pa, joints] of (await markdown('hybrik', '2947017ab8f7e8a61021')).slice(1)) {
    add('hybrik', 'HybrIK (' + backbone + ')', 'SMPL, ' + data, mm(pa), { mpjpe: mm(joints) });
  }
  const fast = markdownTables(await fetchText(poseSources.fast.feed));
  for (const [digest, setting] of [
    ['319732a90fe6227ca80e', 'Non-parametric'],
    ['30985ef3d3a39e78151b', 'SMPL parameter regressor'],
  ]) {
    for (const [model, dataset, value] of reviewedTable(fast, digest)) {
      if (dataset === '3DPW') add('fast', model, setting, mm(value));
    }
  }
  const [mpsPa, mj, mv, mpsError] = await log('mps',
    /--dataset 3dpw --cfg \.\/configs\/repr_table1_3dpw_model\.yaml[\s\S]{0,150}PA-MPJPE: ([\d.]+), MPJPE: ([\d.]+), MPVPE: ([\d.]+), ACC-ERR: ([\d.]+)/g, 4);
  add('mps', 'MPS-Net', 'Video, 3DPW Table 1 checkpoint', mpsPa, { mpjpe: mj, pve: mv, accelError: mpsError });
  const marker = (await markdown('marker', 'dbf6458322962628dae8'))[2];
  add('marker', 'VirtualMarker', 'Human3.6M and 3DPW training', mm(marker[3]), { mpjpe: mm(marker[2]), pve: mm(marker[1]) });

  // The first HTML cell also contains the CrowdHuman score. Work from the
  // right, before the final two Human3.6M columns, to isolate 3DPW.
  const hulk = tables(await fetchText(poseSources.hulk.feed)).map(grid);
  for (const [digest, setting] of [
    ['04f32b9c8800a8da59d0', 'Direct evaluation'],
    ['e4e7ca3674c4294669c0', 'Fine-tuned'],
  ]) {
    for (const r of reviewedTable(hulk, digest).slice(3)) {
      const [pve, mpjpe, pa] = r.slice(-5, -2).map(mm);
      add('hulk', r[0].replace(/ [\d.]+$/, ''), setting, pa, { mpjpe, pve });
    }
  }
  for (const [name, params, , , vertices, joints, pa] of (await markdown('smpler', 'a306a34cdcfa7a90b9b3')).slice(1)) {
    add('smpler', name, 'SMPLer comparison', mm(pa), { mpjpe: mm(joints), pve: mm(vertices), parameters: mm(params) });
  }
  const point = (await markdown('point', 'f35592d100b352555e14'))[2];
  add('point', point[0], '3DPW checkpoint', mm(point[3]), { mpjpe: mm(point[2]) });
  const [sj, satPa, sv] = await log('sat',
    /# 3DPW-test: MPJPE: ([\d.]+)\s+PA-MPJPE: ([\d.]+)\s+MVE: ([\d.]+)\npython main\.py --mode eval --cfg eval_3dpw/g, 3);
  add('sat', 'SAT-HMR', '3DPW checkpoint, one GPU', satPa, { mpjpe: sj, pve: sv });
  for (const [pa, length, label] of (await markdown('int', 'ddb6be22d3de205b1e54')).slice(1)) {
    add('int', 'INT (' + label.split(' ')[0] + ')', 'T=64, temporal embedding length ' + length, mm(pa.split(' ')[0]));
  }
  const gator = (await markdown('gator', 'e23d09daf88abd11cfb9'))[2];
  add('gator', 'GATOR', 'Detected 2D pose, Human3.6M, COCO and MuCo training', mm(gator[2]), { mpjpe: mm(gator[1]) });

  // Nine distributed HMR models. Configuration names distinguish two
  // Twins-SVT checkpoints that otherwise have identical training labels.
  for (const [config, data, backbone, pa] of (await markdown('hmr', 'dd0e0ccd64713a382ea1')).slice(1)) {
    add('hmr', 'HMR (' + backbone + ')', config + ', ' + data, mm(pa));
  }
  // Only configs with an explicit MPJPE/PA-MPJPE order consistent with the
  // values. The CLIFF README appears to reverse its two columns.
  for (const [source, model, digests] of [
    ['mmhmr', 'HMR', ['2a6443536c3b6a925594']],
    ['mmpare', 'PARE', ['7042aeb4ebe58d6e499a', '5fba25917ed903f89dd2']],
    ['mmspin', 'SPIN', ['a2814c8a9622ebe21a3f']],
    ['mmvibe', 'VIBE', ['f08e634c8f28f6ebef53']],
    ['mmhybrik', 'HybrIK', ['2c83e0400deb0a964fd7']],
    ['mmexpose', 'hrnet_hmr_expose_body', ['caa5453dd696c4627fa5']],
  ] as const) {
    const body = await fetchText(poseSources[source].feed);
    if (!body.includes('on 3DPW. Values are MPJPE/PA-MPJPE.')) throw new Error('Missing metric labels for ' + source);
    const grids = markdownTables(body);
    for (const digest of digests) {
      const [config, pair] = reviewedTable(grids, digest)[1];
      const [mpjpe, aligned] = pair.split(' / ').map(mm);
      if (!(aligned <= mpjpe)) throw new Error('Inconsistent 3DPW error order for ' + config);
      add(source, model, 'MMHuman3D, ' + config, aligned, { mpjpe });
    }
  }
  // PoseExaminer links the same original PARE weights, and supplies the
  // missing PVE. Its second row is a separately released trained model.
  const examiner = await markdown('examiner', '5b73ef9fe038bfddf18e');
  const pare = rows.find(r => r.source === 'mmpare' && r.setting?.includes('_no_mosh'));
  if (!pare?.metrics || pare.score !== mm(examiner[1][2]) || pare.metrics.mpjpe !== mm(examiner[1][1])) {
    throw new Error('PoseExaminer and MMHuman3D disagree on PARE');
  }
  pare.metrics.pve = mm(examiner[1][3]);
  pare.link = poseSources.examiner.url + '#evaluation';
  const [, joints, pa, vertices] = examiner[2];
  add('examiner', 'PARE + PoseExaminer', 'Released checkpoint, adversarial training', mm(pa), { mpjpe: mm(joints), pve: mm(vertices) });
  return rows;
}
