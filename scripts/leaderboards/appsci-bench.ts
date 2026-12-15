import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
// Table 12 pools both optimization settings. The separate Table 6 rows have no individual build-time or turn median.
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'appsci-bench',
  paper: '2611.25360',
  terms: 'Results from Tables 4, 6, 7, 9 and 11 of arXiv:2611.25360. The paper lists CC BY 4.0.',
  headline:
    'Table 6 reports MMS@3, the unweighted mean of the seven task scores. Each case uses the worst of three independent builds. The paper tests each harness with and without optimization.',
  reference: ['AppSci'],
  harnesses: 'system',
  parts: {
    airline: { name: 'τ-Airline' },
    calls: { name: 'Calls' },
    slides: { name: 'Slides' },
    cRM: { name: 'CRM' },
    complianceReview: { name: 'Compliance review' },
    o2c: { name: 'O2C' },
    banking: { name: 'τ-Banking' },
  },
  blocks: [
    {
      anchor: 'A2.T6',
      digest: 'f7f708f1052ec469e37c',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
      model: 0,
      score: 9,
      figureDigest: '498d0689634c29728862',
      names: {
        '2': 'Opus 5',
        '3': 'Opus 5',
        '4': 'Opus 5',
        '5': 'Opus 5',
        '6': 'Opus 4.8',
        '7': 'Opus 4.8',
        '8': 'Opus 4.8',
        '9': 'Opus 4.8',
        '10': 'Kimi K3',
        '11': 'Kimi K3',
        '12': 'GPT-5.5',
        '13': 'GPT-5.5',
        '14': 'GPT-5.5',
        '15': 'GPT-5.5',
        '16': 'Sonnet 4.6',
        '17': 'Sonnet 4.6',
        '18': 'Haiku 4.5',
        '19': 'Haiku 4.5',
        '20': 'GPT-OSS-120B',
        '21': 'GPT-OSS-120B',
      },
      harness: 1,
      settings: {
        '2': 'Optimization enabled',
        '3': 'Optimization disabled',
        '4': 'Optimization enabled',
        '5': 'Optimization disabled',
        '6': 'Optimization enabled',
        '7': 'Optimization disabled',
        '8': 'Optimization enabled',
        '9': 'Optimization disabled',
        '10': 'Optimization enabled',
        '11': 'Optimization disabled',
        '12': 'Optimization enabled',
        '13': 'Optimization disabled',
        '14': 'Optimization enabled',
        '15': 'Optimization disabled',
        '16': 'Optimization enabled',
        '17': 'Optimization disabled',
        '18': 'Optimization enabled',
        '19': 'Optimization disabled',
        '20': 'Optimization enabled',
        '21': 'Optimization disabled',
      },
      metrics: { airline: 2, calls: 3, slides: 4, cRM: 5, complianceReview: 6, o2c: 7, banking: 8 },
    },
  ],
  stats: {
    airlineMeanAccuracy: {
      name: 'τ-Airline mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    airlineStd: {
      name: 'τ-Airline MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    callsMeanAccuracy: {
      name: 'Calls mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    callsStd: {
      name: 'Calls MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    slidesMeanAccuracy: {
      name: 'Slides mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    slidesStd: {
      name: 'Slides MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    cRMMeanAccuracy: {
      name: 'CRM mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    cRMStd: {
      name: 'CRM MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    complianceReviewMeanAccuracy: {
      name: 'Compliance review mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    complianceReviewStd: {
      name: 'Compliance review MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    o2cMeanAccuracy: {
      name: 'O2C mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    o2cStd: {
      name: 'O2C MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    bankingMeanAccuracy: {
      name: 'τ-Banking mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 averages accuracy across builds with optimization enabled in AppSci.',
    },
    bankingStd: {
      name: 'τ-Banking MMS@3 standard deviation',
      unit: 'score',
      note: 'Table 11 reports percentage points across trial combinations for three builds.',
    },
    overallMeanAccuracy: {
      name: 'Overall mean accuracy',
      unit: '%',
      better: 'higher',
      note: 'Table 7 reports the mean accuracy across builds and tasks in AppSci with optimization enabled.',
    },
    optEffect: {
      name: 'Optimization effect (MMS@1 points)',
      unit: 'score',
      note: 'Table 9a compares optimization on minus off for the same model and harness across seven tasks.',
    },
    optEffectLow: {
      name: 'Optimization effect (MMS@1, lower 95% limit)',
      unit: 'score',
      note: 'Table 9a compares optimization on minus off for the same model and harness across seven tasks.',
    },
    optEffectHigh: {
      name: 'Optimization effect (MMS@1, upper 95% limit)',
      unit: 'score',
      note: 'Table 9a compares optimization on minus off for the same model and harness across seven tasks.',
    },
    optEffectP: {
      name: 'Optimization effect · p-value',
      unit: 'score',
      note: 'Table 9a compares optimization on minus off for the same model and harness across seven tasks.',
    },
    optEffectHolm: {
      name: 'Optimization effect · Holm-adjusted p-value',
      unit: 'score',
      note: 'Table 9a compares optimization on minus off for the same model and harness across seven tasks.',
    },
    nativeDifference: {
      name: 'Native minus AppSci optimization effect (MMS@1 points)',
      unit: 'score',
      note: 'Table 9b compares the on-minus-off effects in the native harness and AppSci for the same model.',
    },
    nativeDifferenceLow: {
      name: 'Native minus AppSci optimization effect (MMS@1, lower 95% limit)',
      unit: 'score',
      note: 'Table 9b compares the on-minus-off effects in the native harness and AppSci for the same model.',
    },
    nativeDifferenceHigh: {
      name: 'Native minus AppSci optimization effect (MMS@1, upper 95% limit)',
      unit: 'score',
      note: 'Table 9b compares the on-minus-off effects in the native harness and AppSci for the same model.',
    },
    nativeDifferenceP: {
      name: 'Native minus AppSci optimization effect · p-value',
      unit: 'score',
      note: 'Table 9b compares the on-minus-off effects in the native harness and AppSci for the same model.',
    },
    nativeDifferenceHolm: {
      name: 'Native minus AppSci optimization effect · Holm-adjusted p-value',
      unit: 'score',
      note: 'Table 9b compares the on-minus-off effects in the native harness and AppSci for the same model.',
    },
    nativeNoO2C: {
      name: 'Native minus AppSci effect without O2C (MMS@1 points)',
      unit: 'score',
      note: 'Table 9b repeats the comparison of optimization effects without O2C.',
    },
    nativeNoO2CLow: {
      name: 'Native minus AppSci effect without O2C (MMS@1, lower 95% limit)',
      unit: 'score',
      note: 'Table 9b repeats the comparison of optimization effects without O2C.',
    },
    nativeNoO2CHigh: {
      name: 'Native minus AppSci effect without O2C (MMS@1, upper 95% limit)',
      unit: 'score',
      note: 'Table 9b repeats the comparison of optimization effects without O2C.',
    },
  },
};
const source = publishedArxiv(config);
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const result = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    // Match both the numeric grid and the complete figure, including footnotes.
    function reviewed(anchor: string, digest: string, figureDigest: string) {
      const matches = tables.filter(
        (t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest,
      );
      if (matches.length !== 1) throw new Error('Missing or changed table ' + anchor);
      return matches[0].rows;
    }
    const means = reviewed('A3.T7', 'd57e7c4fa142b7148d02', 'd92c8f8b01e602b581fa');
    const spreads = reviewed('A9.T11', 'a66840fc09acb8e38896', '9f704d8e05f4228f34b8');
    const comparisons = reviewed('S3.T4', '9695e630feed009e21c1', '00ed59fe0e672a481fb7');
    const effects = reviewed('A7.T9', 'eb634bbf30b9793d7627', '06049840700a3901f5d1');
    const differences = reviewed('A7.T9', '391984c5fe407f5dd907', '06049840700a3901f5d1');

    type Entry = (typeof result)[number];
    const entry = (model: string, harness: string, on: boolean) => {
      const matches = result.filter(
        (r) =>
          r.model === model &&
          r.harness === harness &&
          r.setting === (on ? 'Optimization enabled' : 'Optimization disabled'),
      );
      if (matches.length !== 1 || !matches[0].metrics)
        throw new Error('Unpaired AppSci configuration ' + model + ' ' + harness);
      return matches[0];
    };
    function add(r: Entry, key: string, v: number) {
      if (!r.metrics || key in r.metrics || !Number.isFinite(v)) throw new Error('Invalid AppSci metric ' + key);
      r.metrics[key] = v;
    }
    const tasks = ['airline', 'calls', 'slides', 'cRM', 'complianceReview', 'o2c', 'banking'];
    for (const values of means.slice(2)) {
      const run = entry(values[0], 'AppSci', true);
      for (const [index, key] of [...tasks, 'overall'].entries()) {
        if (+values[index * 2 + 1] !== (key === 'overall' ? run.score : run.metrics![key]))
          throw new Error('Table 7 MMS@3 mismatch');
        add(run, key + 'MeanAccuracy', Number(values[index * 2 + 2]));
      }
    }
    // The opt/no-opt superscripts are part of the pinned figure hash. Each pair
    // in Table 11 has the enabled row first. Check all seven means and the total.
    const order = ['airline', 'banking', 'complianceReview', 'cRM', 'calls', 'o2c', 'slides'];
    for (const [index, values] of spreads.slice(1).entries()) {
      const model = spreads[1 + 4 * Math.floor(index / 4)][0];
      const run = entry(model, values[1], index % 2 === 0);
      if (+values[9] !== run.score) throw new Error('Table 11 average mismatch');
      for (const [i, key] of order.entries()) {
        const pair = values[i + 2].match(/^(\d+(?:\.\d+)?)\s*±\s*(N\/A|\d+(?:\.\d+)?)\s*[*†‡]?$/);
        if (!pair || +pair[1] !== run.metrics![key]) throw new Error('Table 11 mismatch for ' + key);
        if (pair[2] !== 'N/A') add(run, key + 'Std', Number(pair[2]));
      }
    }
    // A contrast goes on the treatment side only. Its own printed MMS@1 interval
    // never supplies low or high for the MMS@3 headline.
    function effect(run: Entry, key: string, cell: string, p?: string, holm?: string) {
      const parsed = cell.replace(/\s/g, '').match(/^([+-]\d+\.\d+)\[([+-]\d+\.\d+),([+-]\d+\.\d+)\]$/);
      if (!parsed || +parsed[2] > +parsed[1] || +parsed[1] > +parsed[3]) throw new Error('Malformed MMS@1 contrast');
      add(run, key, +parsed[1]);
      add(run, key + 'Low', +parsed[2]);
      add(run, key + 'High', +parsed[3]);
      if (p !== undefined && holm !== undefined) {
        if (!p || !holm || +p < 0 || +p > 1 || +holm < +p || +holm > 1) throw new Error('Invalid contrast p-value');
        add(run, key + 'P', +p);
        add(run, key + 'Holm', +holm);
      }
    }
    for (const [i, [model, app, native, did]] of comparisons.slice(1).entries()) {
      const a = effects[2 * i + 1],
        b = effects[2 * i + 2],
        d = differences[i + 1];
      if (
        a[0] !== model ||
        a[1] !== 'AppSciAgent' ||
        b[0] !== '' ||
        d[0] !== model ||
        a[2] !== app ||
        b[2] !== native ||
        d[1] !== did
      )
        throw new Error('Tables 4 and 9 disagree');
      const appOn = entry(model, 'AppSci', true),
        nativeOn = entry(model, b[1], true);
      entry(model, 'AppSci', false);
      entry(model, b[1], false);
      effect(appOn, 'optEffect', a[2], a[3], a[4]);
      effect(nativeOn, 'optEffect', b[2], b[3], b[4]);
      effect(nativeOn, 'nativeDifference', d[1], d[2], d[3]);
      effect(nativeOn, 'nativeNoO2C', d[4]);
    }

    return result;
  },
};
export default board;
