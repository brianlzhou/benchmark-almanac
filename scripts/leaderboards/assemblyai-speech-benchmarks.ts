// AssemblyAI ranks prerecorded systems by their mean rank across eight error rates.
// The same page reports realtime models and a per-vendor comparison separately.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText, slug } from '../lib/util.ts';

const PAGE = 'https://www.assemblyai.com/benchmarks';
const sections: [string, string, string[]][] = [
  ['cleanWer', 'Clean transcription', ["Common Voice", "LibriSpeech (clean)", "LibriSpeech (other)", "Meanwhile", "Broadcast News", "General Audio", "Medical Dialogue (Specialist)", "Noisy Speech", "Spoken Numbers", "Webinars"]],
  ['verbatimWer', 'Verbatim transcription', ["AMI (headset)", "CORAAL", "CORAAL (long-form)", "Earnings-21", "Earnings-22", "Earnings-22 (full)", "PriMock57", "Rev16", "Alphanumeric Codes", "Broadcast News", "General Audio", "Noisy Speech", "Numbers in Conversation", "Respiratory Consultations", "Spoken Email Addresses", "Verbatim Disfluent Speech", "Webinars"]],
  ['accentedWer', 'Accented speech', ["British", "French", "Indian", "Spanish"]],
  ['entities', 'Entity errors', ["Names", "Organizations", "Locations", "Occupations", "Medical terms", "Dates & times", "Monetary amounts", "Phone numbers", "Credit card numbers", "Email addresses", "URLs"]],
  ['cpWer', 'Speaker-attributed WER', ["AMI", "CallHome", "DiPCo", "NOTSOFAR"]],
  ['der', 'Diarization', ["AMI", "CallHome", "DiPCo", "NOTSOFAR", "VoxConverse", "MSDWild"]],
  ['codeSwitching', 'Code-switching', ["Long EN-DE", "Long EN-ES", "Long EN-FR", "Long EN-IT", "Long EN-PT", "Short EN-DE", "Short EN-ES", "Short EN-FR", "Short EN-IT", "Short EN-PT", "Short EN-DE (cleaner)", "Short EN-ES (cleaner)", "Short EN-FR (cleaner)", "Short EN-IT (cleaner)", "Short EN-PT (cleaner)", "Conversational EN-ES"]],
  ['multilingual', 'Multilingual', ["Spanish", "French", "German", "Italian", "Portuguese", "Dutch", "Hindi", "Japanese · CER", "Chinese · CER"]],
];
const headline = 'System|WER, clean|WER, verbatim|WER, accented|Entities|cpWER|DER|Code-switching|Multilingual|mean rank';
const parts: Record<string, BoardPart> = {
  cleanWer: { name: 'WER, clean', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean word error rate on clean-reference speech.' },
  verbatimWer: { name: 'WER, verbatim', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean word error rate on verbatim-reference speech.' },
  accentedWer: { name: 'WER, accented', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean word error rate on accented English speech.' },
  entities: { name: 'Entities', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean missed-entity error rate.' },
  cpWer: { name: 'cpWER', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean concatenated minimum-permutation word error rate.' },
  der: { name: 'DER', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean diarization error rate.' },
  codeSwitching: { name: 'Code-switching', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean code-switching word error rate.' },
  multilingual: { name: 'Multilingual', group: 'Headline metrics', unit: '%', better: 'lower', note: 'Mean multilingual error rate.' },
};
const component = (key: string, label: string) => key + ':' + slug(label);
for (const [key, group, labels] of sections) {
  for (const label of labels) {
    const metric = component(key, label);
    if (parts[metric]) throw new Error('Duplicate transcription metric ' + metric);
    parts[metric] = { name: label, group, unit: '%', better: 'lower' };
  }
}
function number(s: string) {
  if (s === '—') return undefined;
  // The approximation sign marks a statistical tie after the printed value.
  const m = s.match(/^(\d+(?:\.\d+)?)%?(?:\s*≈)?$/);
  if (!m || !Number.isFinite(Number(m[1]))) throw new Error('Unexpected AssemblyAI value ' + s);
  return Number(m[1]);
}
export function speechRows(html: string): LeaderboardRow[] {
  const grids = tables(html).map(grid => grid.map(row => row.map(cell => cell.text)));
  function table(header: string) {
    const hits = grids.filter(t => t[0]?.join('|') === header);
    if (hits.length !== 1 || hits[0].length < 2) throw new Error('Missing or repeated AssemblyAI table ' + header);
    return hits[0].slice(1);
  }
  const rows = new Map<string, LeaderboardRow & { metrics: Record<string, number> }>();
  const summary = table(headline);
  if (summary.length < 15) throw new Error('Incomplete AssemblyAI comparison');
  for (const r of summary) {
    const model = r[0];
    const score = number(r.at(-1)!);
    if (r.length !== 10 || !model || rows.has(model) || score === undefined || score < 1 || score > summary.length)
      throw new Error('Invalid AssemblyAI mean rank or model');
    const metrics: Record<string, number> = {};
    sections.forEach(([key], i) => {
      const v = number(r[i + 1]);
      if (v !== undefined) metrics[key] = v;
    });
    if (!Object.keys(metrics).length) throw new Error('Missing system metrics');
    rows.set(model, { model, score, metrics });
  }
  for (const [key, , labels] of sections) {
    const seen = new Set<string>();
    for (const [model, mean, ...cells] of table(['System', 'Mean', ...labels].join('|'))) {
      const system = rows.get(model);
      if (!system || seen.has(model) || cells.length !== labels.length) throw new Error('Unmatched AssemblyAI detail row');
      seen.add(model);
      // Some systems cover a subset. Keep each published rate but leave the summary blank if the authors do.
      const printed = number(mean);
      if (system.metrics[key] !== undefined && system.metrics[key] !== printed)
        throw new Error('Inconsistent AssemblyAI summary for ' + model);
      if (system.metrics[key] === undefined && printed !== undefined) system.metrics[key + ':partial'] = printed;
      cells.forEach((cell, i) => {
        const v = number(cell);
        if (v !== undefined) system.metrics[component(key, labels[i])] = v;
      });
    }
    if ([...rows.values()].some(r => r.metrics[key] !== undefined && !seen.has(r.model)))
      throw new Error('Missing AssemblyAI component rows');
  }
  return [...rows.values()];
}

const board: Leaderboard = {
  benchmark: 'assemblyai-speech-benchmarks',
  url: PAGE,
  feed: `${PAGE} (the page's headline comparison table and its component metric tables)`,
  terms: 'AssemblyAI publishes the benchmark page and does not state a separate result reuse license. Results are credited to AssemblyAI with a link to the source.',
  aliases: {
    'Voxtral Mini Transcribe 2': 'voxtral-mini-transcribe-2',
    'Gemini 3.5 Transcribe': 'gemini-3-5-transcribe',
    'OpenAI GPT-4o Transcribe': 'gpt-4o-transcribe',
  },
  headline: 'AssemblyAI reports the mean rank for prerecorded speech. Lower ranks are better. The separate error rates are percentages.',
  parts,
  stats: Object.fromEntries(sections.map(([key, group]) => [key + ':partial', {
    name: group + ' mean on the reported subset', unit: '%', better: 'lower' as const,
    note: 'AssemblyAI gives this mean in the detailed table and leaves the summary cell blank.',
  }])),
  async fetch() {
    return speechRows(await fetchText(PAGE, { headers: { accept: 'text/html' } }));
  },
};
export default board;
