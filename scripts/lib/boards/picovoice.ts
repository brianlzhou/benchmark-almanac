// Picovoice reports separate results by language, engine mode and measure.
// Keep the source's Average column. There is no score across these tables.
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';

export const picovoiceId = 'picovoice-speech-to-text-benchmark';
export const picovoiceRepo = 'Picovoice/speech-to-text-benchmark';
const batch = 'Batch Engines Word Error Rate';
const stream = 'Streaming Engines Word Error Rate';
const punct = 'Streaming Engines Punctuation Error Rate';
const char = 'Streaming Engines Character Error Rate';
const cpu = 'Core-Hour & Model Size';
const delay = 'Word Emission Latency';
const ram = 'Peak Memory Usage';
const topics = new Map([
  [batch, 'batch-wer'], [stream, 'stream-wer'], [punct, 'stream-per'], [char, 'stream-cer'],
  [cpu, 'cpu-size'], [delay, 'latency'], [ram, 'memory'],
]);
const languages = new Map([
  ['English', 'en'], ['French', 'fr'], ['German', 'de'], ['Italian', 'it'], ['Spanish', 'es'],
  ['Portuguese', 'pt'], ['Korean', 'ko'], ['Japanese', 'ja'], ['Mandarin', 'zh'],
]);
const cn = new Map([
  ['ko', ['CommonVoice', 'Zeroth Korean', 'Pansori']], ['ja', ['CommonVoice', 'JSUT Basic', 'Fleurs']],
  ['zh', ['CommonVoice', 'AISHELL-2 iOS', 'Fleurs', 'SpeechIO']],
]);
const computer = 'Picovoice used Ubuntu 22.04 on an AMD Ryzen 9 5900X with 64 GB of RAM.';
const pt = ' Amazon, Azure and Google used Brazilian Portuguese.';
const stats = new Map<string, [string, string, string][]>([
  [cpu, [['Core-Hours', 'CPU time per 100 hours of recorded speech.', 'core-hours'],
         ['Model Size / MB', 'Total size of the acoustic and language models.', 'MB']]],
  [delay, [['Latency (ms)', 'Mean delay between the end of a spoken word and its transcription.', 'ms']]],
  [ram, [['Peak Memory Usage (MB)', 'Maximum RAM the engine used during transcription.', 'MB']]],
]);

function scope(lang: string, code: string, measure: string): Pick<MeasureTable, 'columns' | 'condition'> {
  const units = stats.get(measure);
  if (units) return {
    columns: units.map(([name, definition, unit]) => ({ name, definition, unit, better: 'lower', kind: 'stat' })),
    condition: measure === cpu ? computer + ' Ten cores processed all of LibriSpeech test-clean. This test excludes Whisper Large.'
      : measure === delay ? 'Picovoice sampled 100 files at random from LibriSpeech test-clean for this streaming test.'
      : computer + ' The table covers streaming engines that run locally.',
  };
  const datasets = measure === char ? cn.get(code)!
    : measure === punct ? ['CommonVoice', 'Fleurs', ...(code === 'pt' || cn.has(code) ? [] : ['VoxPopuli'])]
    : code === 'en' ? ['LibriSpeech test-clean', 'LibriSpeech test-other', 'TED-LIUM', 'CommonVoice']
    : ['CommonVoice', 'Multilingual LibriSpeech', ...(code === 'pt' ? [] : ['VoxPopuli'])];
  const what = measure === char ? 'Character error rate' : measure === punct ? 'Punctuation error rate' : 'Word error rate';
  const mode = measure === batch ? 'batch' : 'streaming';
  const condition = 'Picovoice compared ' + lang + ' ' + mode + ' transcripts against the references for each dataset.'
    + (measure === punct ? ' This test counts periods and question marks.' : '')
    + (code === 'pt' ? pt : '');
  const columns = [...datasets, 'Average'].map((name): MeasureColumn => ({
    name, definition: name === 'Average' ? 'Picovoice’s published average across the datasets in this table.' : what + ' on ' + name + '.',
    unit: '%', better: 'lower', kind: 'score',
  }));
  return { columns, condition };
}

function system(code: string, label: string): Pick<MeasureRow, 'model' | 'setting'> {
  // The README calls one row Large V3, but the values use the Large engine key.
  // Preserve the printed label without choosing a checkpoint for Large.
  const size = label.match(/^Whisper (Tiny|Base|Small|Medium)$/)?.[1].toLowerCase();
  if (!size) return {};
  // The source uses English-only checkpoints for English and multilingual ones elsewhere.
  return { model: 'whisper-' + size + (code === 'en' ? '-en' : '') };
}

function cells(line: string): string[] {
  if (!/^\|.+\|$/.test(line)) throw new Error('Picovoice table row changed');
  return line.slice(1, -1).split('|').map((v) => v.trim());
}

export function parsePicovoice(markdown: string, sha: string, retrieved: string): MeasureTable[] {
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Invalid Picovoice revision');
  const lines = markdown.split(/\r?\n/).map((line) => line.trim());
  const start = lines.indexOf('## Results');
  if (start < 0 || !lines.includes('# Speech-to-Text Benchmark') || !markdown.includes('[Picovoice](https://picovoice.ai)'))
    throw new Error('Missing Picovoice results');
  const expected = [...languages].flatMap(([name, code]) => {
    const measures = cn.has(code) ? [char, punct] : [batch, stream, punct, ...(code === 'en' ? [cpu, delay, ram] : [])];
    return ['### ' + name, ...measures.map((m) => '#### ' + m)];
  });
  const tables: MeasureTable[] = [];
  let lang = '', measure = '';
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('#')) {
      if (measure || expected.shift() !== line) throw new Error('Picovoice result headings changed at ' + line);
      if (line.startsWith('### ')) lang = line.slice(4);
      else measure = line.slice(5);
      continue;
    }
    if (!line.includes('|')) continue;
    if (!lang || !measure) throw new Error('Unexpected Picovoice table');
    const code = languages.get(lang)!;
    const { columns, condition } = scope(lang, code, measure);
    const names = ['Engine', ...columns.map((c) => c.name)];
    const first = i + 1;
    const separator = cells(lines[i + 1] ?? '');
    if (JSON.stringify(cells(line)) !== JSON.stringify(names) || separator.length !== names.length ||
        !separator.every((v) => /^:?-+:?$/.test(v))) throw new Error('Picovoice columns changed for ' + lang + ' ' + measure);
    const rows: MeasureRow[] = [];
    const seen = new Set<string>();
    for (i += 2; lines[i]?.startsWith('|'); i++) {
      const [label, ...numbers] = cells(lines[i]);
      const key = label.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || seen.has(key) || !/^[\w .()+/-]+$/.test(label) || numbers.length !== columns.length)
        throw new Error('Bad or duplicate Picovoice row at line ' + (i + 1));
      seen.add(key);
      const values = numbers.map((s, j) => {
        const percent = columns[j].unit === '%';
        if (!(percent ? /^(?:0|[1-9]\d*)\.\d%$/ : /^(?:0|[1-9]\d*)(?:\.\d+)?$/).test(s))
          throw new Error('Unexpected Picovoice unit at line ' + (i + 1));
        const v = Number(s.replace(/%$/, ''));
        if (!Number.isFinite(v) || (percent ? v > 100 : v <= 0)) throw new Error('Invalid Picovoice value');
        return v;
      });
      if (!stats.has(measure)) {
        const mean = values.slice(0, -1).reduce((a, b) => a + b, 0) / (values.length - 1);
        if (Math.abs(values.at(-1)! - mean) > 0.100001) throw new Error('Check published Picovoice average for ' + label);
      }
      rows.push({ label, ...system(code, label), values });
    }
    if (!rows.length) throw new Error('Empty Picovoice table');
    tables.push({
      key: code + '-' + topics.get(measure), title: lang + ' · ' + measure,
      source: 'https://github.com/' + picovoiceRepo + '/blob/' + sha + '/README.md#L' + first + '-L' + i,
      locator: 'Results, ' + lang + ', ' + measure + ', lines ' + first + '–' + i + '.',
      retrieved, condition,
      ...(code === 'en' && measure === batch ? { note: 'The source labels one row Whisper Large V3. The results file stores those values under WHISPER_LARGE, which the engine code maps to large-v1. The checkpoint remains uncertain.' } : {}),
      columns, rows,
    });
    i--;
    measure = '';
  }
  if (expected.length || measure || tables.length !== 27) throw new Error('Incomplete Picovoice results');
  return tables;
}
