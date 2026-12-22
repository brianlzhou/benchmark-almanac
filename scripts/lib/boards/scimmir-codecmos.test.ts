import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sciMMIRRows } from '../../leaderboards/scimmir.ts';
import { codecMOSRows } from '../../leaderboards/codecmos-accent.ts';

const header = 'ALL Figure* Table* Model' + ' txt→img img→txt'.repeat(3) + ' MRR Hits@10'.repeat(6);
const models = [
  'CLIP-base', 'CLIP-base+BERT', 'BLIP-base', 'FT BLIP-base+BERT', 'BLIP2-FLAN-T5-XL', 'CLIP-base+OCR',
  'CLIP-base', 'BLIP-base', 'BLIP2-FLAN-T5-XL', 'BLIP2-FLAN-T5-XXL', 'BLIP2-OPT-2.7B',
  'ZS\nBLIP2-OPT-6.7B', 'LLaVA-V1.5-7B', 'mPLUG-Owl2-LLaMA2-7B', 'Kosmos-2', 'LLaMA-Adapter2-7B',
];
const values = '0.025 0.031 0.012 0.025 0.028 0.035 0.016 0.035 0.020 0.021 0.003 0.000';
const paper = [header, ...models.map(model => model + ' ' + values), 'Table 4: The main results of SciMMIR benchmark.'].join('\n');

test('SciMMIR reads all directions and subsets with centered FT and ZS labels', () => {
  const rows = sciMMIRRows(paper.replace('0.025', '8.13'));
  assert.equal(rows.length, 16);
  assert.equal(rows.filter(r => r.setting === 'fine-tuned').length, 6);
  assert.equal(rows.filter(r => r.setting === 'zero-shot').length, 10);
  assert.equal(rows[0].score, 8.13);
  assert.equal(rows[8].score, 0.025);
  assert.deepEqual(rows[8].metrics, {
    txtToImg: 0.025, txtToImgHits10: 0.031, imgToTxt: 0.012, imgToTxtHits10: 0.025,
    'Figuretxt→imgMRR': 0.028, 'Figuretxt→imgHits@10': 0.035, 'Figureimg→txtMRR': 0.016, 'Figureimg→txtHits@10': 0.035,
    'Tabletxt→imgMRR': 0.020, 'Tabletxt→imgHits@10': 0.021, 'Tableimg→txtMRR': 0.003, 'Tableimg→txtHits@10': 0,
  });
});

test('SciMMIR rejects caption, header, setting, model and cell drift', () => {
  for (const [from, to] of [
    ['Table 4:', 'Table 5:'], ['Figure* Table*', 'Table* Figure*'], ['txt→img', 'img→txt'],
    ['FT ', ''], ['ZS', 'FT'], ['Kosmos-2', 'BLIP-base'], ['0.031', 'NaN'], ['0.012', '101.00'], ['0.012', '0.1'],
    ['0.012', ''], ['Table 4:', '1.23 Table 4:'], ['LLaMA-Adapter2-7B ' + values, ''],
  ]) assert.throws(() => sciMMIRRows(paper.replace(from, to)), /SciMMIR/);
});

const systems = [
  'NanoCodec', 'FACodec', 'NeuCodec', 'SNAC', 'Mimi 4.4kbps', 'WavTokenizer 40hz', 'DAC 6kbps',
  'SpeechTokenizer 2 layers', 'Encodec 1.5kbps', 'CosyVoice 2', 'OpenAudio s1 mini', 'Llasa-1B',
  'Chatterbox', 'NeuTTS Air', 'IndexTTS2', 'TorToiSe', 'VoiceStar', 'XTTS', 'MaskGCT', 'VevoTTS',
  'FireRedTTS', 'MetaVoice', 'VALL-E-X', 'Orpheus-TTS',
];
const columns = ['System', 'S-NAT', 'S-SPK-SIM', 'S-ACC-SIM', 'O-WER', 'O-SPK-SIM', 'O-ACC-SIM', 'O-UTMOS'];
const tr = (cells: string[]) => '<tr>' + cells.map(v => '<td>' + v + '</td>').join('') + '</tr>';
const system = (model: string) => tr([model, '4.430 <math alttext="\\pm"><mo>±</mo></math> 0.052',
  '4.241 ± 0.071', '4.097 ± 0.082', '0.143', '0.724', '0.687', '4.349']);
const html = '<figure><figcaption>Table 1 : System-level evaluation results, 95% confidence intervals</figcaption>' +
  '<table>' + tr(columns) + system('Ground Truth') +
  systems.map(name => system(name + ' [ 9 , 26 ]')).join('') + '</table></figure>';

test('CodecMOS excludes the reference and preserves three separate confidence intervals', () => {
  const rows = codecMOSRows(html);
  assert.equal(rows.length, 24);
  assert.deepEqual(rows[9], {
    model: 'CosyVoice 2', score: 4.43, low: 4.378, high: 4.482,
    metrics: {
      speakerSimilarity: 4.241, speakerSimilarityLow: 4.17, speakerSimilarityHigh: 4.312,
      accentSimilarity: 4.097, accentSimilarityLow: 4.015, accentSimilarityHigh: 4.179,
      objectiveWer: 0.143, objectiveSpeakerSimilarity: 0.724, objectiveAccentSimilarity: 0.687, objectiveUtmos: 4.349,
    },
  });
});

test('CodecMOS rejects missing bounds, renamed columns, changed confidence level and roster damage', () => {
  const changed = (a: string, b: string) => html.replace(system('NanoCodec [ 9 , 26 ]'), system('NanoCodec [ 9 , 26 ]').replace(a, b));
  for (const bad of [
    html + html, html.replace('95%', '90%'), html.replace('O-WER', 'O-OTHER'),
    html.replace('Ground Truth', 'Other'), html.replace('NanoCodec', 'Different'), html.replace('FACodec ', 'NanoCodec '),
    html.replace(system('SNAC [ 9 , 26 ]'), ''), changed('± 0.071', ''), changed('0.082', '0.000'),
    changed('0.143', ''), changed('0.724', 'NaN'), changed('4.430', '6.000'),
  ]) assert.throws(() => codecMOSRows(bad), /CodecMOS|duplicate/);
});
