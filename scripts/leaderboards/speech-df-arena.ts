// Each Gradio grid is followed by its metric caption. The first metric is error rate (%).
// The separately published Elo ratings predate several systems and use short identifiers.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, slug } from '../lib/util.ts';
import { type GradioTableValue, type GradioConfig, findGradioTable, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://speech-arena-2025-speech-df-arena.hf.space/config';
const datasets = [
  'In The Wild', 'ASV2019', 'ASV2021LA', 'ASV2021DF', 'ASV2024-Eval', 'Fake or Real', 'Codecfake',
  'ADD 2022 Track 1', 'ADD 2022 Track 3', 'ADD 2023 R1', 'ADD 2023 R2', 'DFADD', 'LibriSeVoc', 'SONAR',
];
const headers = ['System', 'License', 'Date Added', 'Num Params (M)', 'Pooled', 'Average', ...datasets];
const measures = [
  { key: 'eer', label: 'EER (%)', group: 'Equal error rate', unit: '%', better: 'lower' },
  { key: 'accuracy', label: 'Accuracy (%)', group: 'Accuracy', unit: '%', better: 'higher' },
  { key: 'f1', label: 'F1 scores', group: 'F1', unit: 'score', better: 'higher' },
] as const;
const parts: Record<string, BoardPart> = {};
for (const { key, group, unit, better } of measures) {
  for (const name of datasets) parts[key + '_' + slug(name)] = { name, group, unit, better };
}

// Match the legacy spellings where the identifier and the system agree. Ambiguous names
// such as resemble_ai and whispeak now have more than one possible checkpoint on this board.
const ratings = new Map(Object.entries({
  xlsr_mamba: 'XLSR Mamba', 'BiCrossMamba-ST': 'BiCrossMamba-ST', xlsr_sls: 'XLSR+SLS',
  nes2net_x: 'Nes2NetX', wav2vec2_aasist: 'Wav2Vec2 AASIST', whisper_mesonet: 'Whisper Mesonet',
  wav2vec2_ecapa: 'Wav2Vec2 ECAPA', wavlm_ecapa: 'WavLM ECAPA', rawgat_st: 'RawGatST',
  hubert_ecapa: 'Hubert ECAPA', aasist: 'AASIST', rawnet_2: 'Rawnet2', syntra: 'Syntra Detector',
}));

const board: Leaderboard = {
  benchmark: 'speech-df-arena', feed, url: 'https://huggingface.co/spaces/Speech-Arena-2025/Speech-DF-Arena',
  terms: 'The Speech DF Arena team publishes the three tables in the public Gradio configuration, with no robots.txt restriction.',
  headline: 'Equal error rate on all 14 datasets pooled together. The date is when the board added the system.',
  parts,
  stats: {
    eerAverage: { name: 'Mean equal error rate', unit: '%', better: 'lower' },
    accuracy: { name: 'Pooled accuracy', unit: '%', better: 'higher' },
    accuracyAverage: { name: 'Mean accuracy', unit: '%', better: 'higher' },
    f1: { name: 'Pooled F1', unit: 'score', better: 'higher' },
    f1Average: { name: 'Mean F1', unit: 'score', better: 'higher' },
    elo: { name: 'Elo', unit: 'elo', better: 'higher', note: 'Each dataset counts as a match. The system with the lower error rate wins.' },
  },
  async fetch() {
    const cfg = await fetchJson<GradioConfig & { space_id: string }>(feed);
    if (cfg.space_id !== 'Speech-Arena-2025/Speech-DF-Arena') throw new Error('Speech DF Arena: wrong Space');
    const components = cfg.components ?? [];
    const rows = new Map<string, LeaderboardRow>();
    for (const { key, label, unit } of measures) {
      const index = components.findIndex((c) => String(c.props?.value).includes('Table: ' + label));
      const table = components[index - 1]?.props?.value as GradioTableValue | undefined;
      if (table?.headers?.join('|') !== headers.join('|')) throw new Error('Speech DF Arena: missing ' + label);
      const seen = new Set<string>();
      for (const [name, license, added, params, ...values] of table.data) {
        const link = String(name).match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
        const date = String(added).match(/^(\d\d)\/(\d\d)\/(\d{4})$/);
        const model = link?.[1];
        const valid = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= (unit === '%' ? 100 : 1);
        if (!model || !link || seen.has(model) || !date || !values.every(valid) || values.length !== 16 ||
            typeof params !== 'number' || !(params > 0) || typeof license !== 'string') {
          throw new Error('Speech DF Arena: invalid ' + label + ' row for ' + name);
        }
        seen.add(model);
        const row = rows.get(model);
        const day = [date[3], date[2], date[1]].join('-');
        const size = params / 1_000;
        if (key !== 'eer' && (row?.date !== day || row.params !== size || row.license !== license || row.link !== link[2])) {
          throw new Error('Speech DF Arena: tables disagree about ' + model);
        }
        const [pooled, average, ...scores] = values;
        const metrics = { ...row?.metrics };
        if (key !== 'eer') metrics[key] = pooled;
        metrics[key + 'Average'] = average;
        datasets.forEach((name, i) => { metrics[key + '_' + slug(name)] = scores[i]; });
        rows.set(model, {
          model, link: link[2], date: day, params: size, license,
          open: license === 'Open' ? true : ['Closed', 'Proprietary'].includes(license) ? false : undefined,
          score: row?.score ?? pooled, metrics,
        });
      }
      if (seen.size !== rows.size) throw new Error('Speech DF Arena: missing systems for ' + label);
    }
    const elo = findGradioTable(cfg, (h) => h.join('|') === 'System|elo', 'Speech DF Arena');
    for (const [id, value] of elo.data) {
      const row = rows.get(ratings.get(String(id)) ?? '');
      if (row?.metrics && typeof value === 'number' && Number.isFinite(value)) row.metrics.elo = value;
    }
    return verifyRows([...rows.values()], 28, 'Speech DF Arena');
  },
};
export default board;
