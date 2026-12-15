// Oun MengHeang, Khmer Handwritten OCR v3, Results, Full pages (read_page), Street photos (WildKhmerST test photos, 1,504 Khmer lines). Native line detector and docTR FAST alternative.
import type { Leaderboard } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://huggingface.co/mengheang/khmer-handwritten-ocr';

export default {
  benchmark: 'wildkhmerst',
  url: 'https://huggingface.co/mengheang/khmer-handwritten-ocr',
  feed,
  host: 'Oun MengHeang',
  static: 'paper',
  terms: 'The author publishes the Khmer Handwritten OCR model card on Hugging Face under CC BY-NC 4.0.',
  headline: 'Line character error rate covers all 1,504 annotated Khmer lines in the WildKhmerST test photos. The scorer treats a missed line as empty.',
  stats: {
    lineHeight: { name: 'Recognizer input height (pixels)', unit: 'count' },
    lineWidthLimit: { name: 'Recognizer maximum width (pixels)', unit: 'count' },
    cnnStages: { name: 'Recognizer convolution stages', unit: 'count' },
    widthReduction: { name: 'Recognizer width reduction factor', unit: 'score' },
    lstmLayers: { name: 'Bidirectional LSTM layers', unit: 'count' },
    lstmHidden: { name: 'LSTM hidden size', unit: 'count' },
    outputSymbols: { name: 'Output symbols before the CTC blank', unit: 'count' },
    detectorLimit: { name: 'Detector maximum long side (pixels)', unit: 'count' },
    detectorThreshold: { name: 'Detector post-processing threshold', unit: 'score' },
    recognizerPretrainEpochs: { name: 'Recognizer pre-training epochs', unit: 'count' },
    recognizerSyntheticEpochs: { name: 'Synthetic handwriting epochs', unit: 'count' },
    recognizerFinetuneEpochs: { name: 'Recognizer fine-tuning epochs', unit: 'count' },
    detectorEpochs: { name: 'Detector training epochs', unit: 'count' },
    found: { name: 'Lines found at IoU ≥ 0.5', unit: '%', better: 'higher' },
    lines: { name: 'Annotated Khmer lines', unit: 'count' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const description = text(html);
    const pages = reviewedTable(tables(html).map(grid), '55ddf81b5364552a331c');
    const [name, found, error, alternative] = pages[2];
    const other = alternative.match(/^([\d.]+)% found, ([\d.]+)% line CER$/);
    if (!name.includes('WildKhmerST test photos, 1,504 Khmer lines') || !other ||
        !description.includes('empty if missed') || !description.includes('greedy decoding') ||
        !description.includes('ResNet-18') || !description.includes('CRNN + CTC')) {
      throw new Error('WildKhmerST full-photo protocol changed');
    }
    const details = tables(html).map(grid).filter(t => t[0]?.join('|') === 'Part|Details');
    const [recognizer, detector] = details.map(t => Object.fromEntries(t.slice(1)));
    if (details.length !== 2 || !recognizer.Decoding?.includes('Greedy (default)') ||
        !detector.Network?.includes('ResNet-18')) throw new Error('Changed Khmer OCR components');
    function measure(source: string, pattern: RegExp): number {
      const found = pattern.exec(source);
      if (!found) throw new Error('Missing Khmer OCR detail');
      return numberIn(found[1].replaceAll(',', ''));
    }
    const line = {
      lineHeight: measure(recognizer.Input, /height ([\d,]+) px/),
      lineWidthLimit: measure(recognizer.Input, /max ([\d,]+) px/),
      cnnStages: measure(recognizer.CNN, /(\d+) stages/),
      widthReduction: measure(recognizer.CNN, /reduces width by (\d+)/),
      lstmLayers: measure(recognizer['Sequence model'], /(\d+)-layer bidirectional LSTM/),
      lstmHidden: measure(recognizer['Sequence model'], /hidden size (\d+)/),
      outputSymbols: measure(recognizer.Output, /(\d+) symbols/),
      recognizerPretrainEpochs: measure(description, /Pre-training\s*\((\d+) epochs\)/),
      recognizerSyntheticEpochs: measure(description, /Synthetic handwriting\s*\((\d+) epochs\)/),
      recognizerFinetuneEpochs: measure(description, /Fine-tuning\s*\((\d+) epochs\)/),
    };
    const nativeDetector = {
      detectorLimit: measure(detector.Input, /at most ([\d,]+) px/),
      detectorThreshold: measure(detector['Post-processing'], /Threshold (\d+\.\d+)/),
      detectorEpochs: measure(description, /Line detector:\s*(\d+) epochs/),
    };
    // This statement licenses the native release. The separate docTR FAST
    // component has no license statement in the results table.
    const license = description.match(/this model is released under (CC BY-NC 4\.0) \(non-commercial use only\)/)?.[1];
    if (!license) throw new Error('Changed Khmer OCR release license');
    const setting = 'Greedy decoding without a language model';
    return checked([
      {
        model: 'Khmer Handwritten OCR v3 (ResNet-18 detector)', setting, license,
        score: numberIn(error.replace(/ line CER$/, '')), metrics: { found: numberIn(found), lines: 1504, ...line, ...nativeDetector },
      },
      {
        model: 'Khmer Handwritten OCR v3 (docTR FAST detector)', setting,
        score: numberIn(other[2]), metrics: { found: numberIn(other[1]), lines: 1504, ...line },
      },
    ], 2);
  },
} satisfies Leaderboard;
