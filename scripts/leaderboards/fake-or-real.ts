// Speech DF Arena public Gradio configuration, components 12, 9 and 15, Fake or Real column, labeled Accuracy (%), EER (%) and F1 scores. Joined by the model name, link, date, size and license. Pooled and Average are other measures.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';
import type { GradioConfig, GradioTableValue } from '../lib/boards/lb-w4-hf-util.ts';

const protocol = 'https://raw.githubusercontent.com/Speech-Arena/speech_df_arena/HEAD/protocol_files/fake_or_real.csv';

const feed = 'https://speech-arena-2025-speech-df-arena.hf.space/config';

export default {
  benchmark: 'fake-or-real',
  url: 'https://huggingface.co/spaces/Speech-Arena-2025/Speech-DF-Arena',
  feed,
  host: 'Speech DF Arena',
  terms: 'The Speech DF Arena team publishes per-dataset results in the public configuration of its Hugging Face Space and publishes the protocol on GitHub.',
  headline: 'The score is accuracy on the full FoR-norm test split, with 2,264 real and 2,264 synthetic recordings. Speech DF Arena also reports equal error rate and F1. Dates indicate when the board added each system.',
  stats: {
    eer: { name: 'Equal error rate', unit: '%', better: 'lower' },
    f1: { name: 'F1', unit: 'score', better: 'higher' },
    real: { name: 'Real test recordings', unit: 'count' },
    fake: { name: 'Synthetic test recordings', unit: 'count' },
  },
  async fetch() {
    const cfg = await fetchJson<GradioConfig & { space_id: string }>(feed);
    if (cfg.space_id !== 'Speech-Arena-2025/Speech-DF-Arena') throw new Error('Wrong Speech DF Arena Space');
    const files = parseCsv(await fetchText(protocol));
    const real = files.filter(f => f.file_name.includes('/for-norm/testing/real/') && f.label === 'bonafide').length;
    const fake = files.filter(f => f.file_name.includes('/for-norm/testing/fake/') && f.label === 'spoof').length;
    if (real !== 2264 || fake !== 2264 || files.length !== real + fake || new Set(files.map(r => r.file_name)).size !== files.length) {
      throw new Error('The FoR-norm test protocol changed');
    }
    const components = cfg.components ?? [];
    function column(label: string, limit: number) {
      const captions = components.flatMap((c, i) => String(c.props?.value).includes('Table: ' + label) ? [i] : []);
      const table = components[captions[0] - 1]?.props?.value as GradioTableValue | undefined;
      const h = table?.headers ?? [];
      const col = h.indexOf('Fake or Real');
      if (captions.length !== 1 || !table || col < 6 || h.lastIndexOf('Fake or Real') !== col ||
          h.slice(0, 6).join('|') !== 'System|License|Date Added|Num Params (M)|Pooled|Average') {
        throw new Error('Missing FoR-norm ' + label);
      }
      const values = new Map<string, { value: number, date: string, params: number, license: string, link: string }>();
      for (const row of table.data) {
        const link = String(row[0]).match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
        const date = String(row[2]).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        const license = row[1], params = row[3], value = row[col];
        if (!link || !date || values.has(link[1]) || row.length !== h.length || typeof license !== 'string' ||
            typeof params !== 'number' || !(params > 0) || typeof value !== 'number' || !(value >= 0 && value <= limit)) {
          throw new Error('Invalid FoR-norm ' + label + ' entry');
        }
        values.set(link[1], { value, date: [date[3], date[2], date[1]].join('-'), params: params / 1000, license, link: link[2] });
      }
      return values;
    }
    const accuracy = column('Accuracy (%)', 100), eer = column('EER (%)', 100), f1 = column('F1 scores', 1);
    if (accuracy.size !== eer.size || accuracy.size !== f1.size) throw new Error('FoR-norm runs differ');
    return checked([...accuracy].map(([model, { value, date, params, license, link }]) => {
      const error = eer.get(model), f = f1.get(model);
      if (!error || !f || [error, f].some(v => v.date !== date || v.link !== link || v.params !== params || v.license !== license)) {
        throw new Error('Inconsistent FoR-norm system ' + model);
      }
      const open = license === 'Open' ? true : ['Closed', 'Proprietary'].includes(license) ? false : undefined;
      return { model, score: value, date, params, license, open, link, setting: 'FoR-norm',
        metrics: { eer: error.value, f1: f.value, real, fake } };
    }), 28);
  },
} satisfies Leaderboard;
