import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { text } from '../html.ts';
import { fetchText } from '../util.ts';
import { LANGUAGE_SPECS, OPEN_TTS_FEED, OPEN_TTS_URL } from './open-tts.ts';

export const id = 'open-tts-leaderboard-1-11';
export const url = OPEN_TTS_URL + '?version=1.11.1';
const languages = LANGUAGE_SPECS.map(([flag, name]) => flag + ' ' + name);
const datasets = ['Seed-TTS', 'CV3-Eval', 'MiniMax', 'Neyshekar', 'ZTTS2-Mini-clean', 'Gradium-hard'];
const languageHeaders = LANGUAGE_SPECS.map(([flag, , type]) => flag + ' ' + type);
const er = 'Average ER ⬇️', speed = 'Average RTFx ⬆️', sim = 'Average SIM ⬆️';
const english = 'UTMOS (en) ⬆️', korean = 'KOMOS (ko) ⬆️';
type View = 'all' | 'en';
export type Grid = { headers: string[]; data: unknown[][] };
type Resolve = (label: string) => string | undefined;

function check(ok: unknown, hint: string): asserts ok {
  if (!ok) throw new Error('Open TTS 1.11.1: check ' + hint);
}

export function decodeGrid(stream: string): Grid {
  const payload = stream.match(/^event: complete\r?\ndata: (.+)/m)?.[1];
  check(payload && !/^event: error/m.test(stream), 'incomplete leaderboard event');
  // Gradio writes bare NaN for absent cells. Never rewrite text inside a model name.
  const json = payload.replace(/"(?:\\.|[^"\\])*"|\bNaN\b/g, v => v === 'NaN' ? 'null' : v);
  const value = JSON.parse(json)?.[0]?.value;
  check(Array.isArray(value?.headers) && Array.isArray(value?.data), 'table structure');
  return value;
}

export async function getGrid(view: View, clone: boolean) {
  // Public table filter, pinned to the Space's December 23 version. The zero is its sample seed.
  const data = ['23-12-2026', '', 35.3, 57, view === 'en' ? languages.slice(0, 1) : languages, datasets, clone, [], 0, 'all'];
  const reply = await fetchText(OPEN_TTS_FEED, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data }),
  }, 1, 30_000);
  const event = JSON.parse(reply)?.event_id;
  check(typeof event === 'string' && /^[a-f0-9]{32}$/.test(event), 'event id');
  return decodeGrid(await fetchText(OPEN_TTS_FEED + '/' + event, {}, 1, 55_000));
}

export function parseGrid(grid: Grid, view: View, clone: boolean) {
  const all = view === 'all';
  const headers = ['Rank', 'Model', ...(all ? ['Coverage'] : []), er, ...(all ? [] : ['Samples']), speed,
    ...(all ? [korean] : []), english, ...(clone ? [sim] : []),
    ...(all ? languageHeaders.flatMap((title, i) => [title, LANGUAGE_SPECS[i][0] + ' samples']) : []),
    'Size (B)', 'Checkpoint Size (GB)', 'License', '# languages', 'Voice cloning', 'Batch inference', 'Transformers'];
  check(grid.headers.length === headers.length && headers.every((h, i) => grid.headers[i] === h), 'columns');
  const seen = new Set<string>();
  let ranked = 0;
  return grid.data.map((cells, index) => {
    check(Array.isArray(cells) && cells.length === headers.length, 'row width');
    const cell = (h: string) => cells[headers.indexOf(h)];
    function number(h: string, max = Infinity) {
      const v = cell(h);
      check(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max, h);
      return v;
    }
    const optional = (h: string, max: number) => cell(h) === null ? null : number(h, max);
    const raw = cell('Model');
    check(typeof raw === 'string', 'model');
    const anchor = raw.match(/^<a [^>]*href="(https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+)"[^>]*>([^<>]+)<\/a>/);
    check(anchor, 'model link');
    const [, link, label] = anchor;
    const repo = link.slice('https://huggingface.co/'.length);
    check((label === repo || label.startsWith(repo + ' (')) && !seen.has(label), 'model identity');
    seen.add(label);

    const parts = all ? languageHeaders.map(h => optional(h, 100)) : [];
    const count = all ? parts.filter(v => v !== null).length : 1;
    check(count > 0 && (!all || cell('Coverage') === count + '/' + languages.length), 'coverage');
    // The publisher ranks only entries covering every selected language. An incomplete
    // row has its own mean but no rank, even if its mean beats the full-coverage runs.
    const eligible = !all || count === languages.length;
    if (eligible) ranked++;
    check(eligible ? cell('Rank') === ranked && ranked === index + 1 : cell('Rank') === null, 'published rank');
    const declared = cell('# languages');
    check(typeof declared === 'string' && (declared === '—' || /^[1-9]\d*$/.test(declared)), 'language count');
    const license = cell('License');
    check(typeof license === 'string', 'license');
    return {
      label, link, license: text(license), parts, count, rank: eligible ? ranked : null,
      score: number(er, 100), rtfx: number(speed), params: number('Size (B)'), gb: number('Checkpoint Size (GB)'),
      declared: declared === '—' ? null : Number(declared), utmos: optional(english, 5),
      komos: all ? optional(korean, 5) : null, sim: clone ? number(sim, 100) : null,
    };
  });
}

type RecordRow = ReturnType<typeof parseGrid>[number];
function stat(name: string, definition: string, unit: string): MeasureColumn {
  return { name, definition, unit, kind: 'stat', better: null };
}
function score(name: string, definition: string, unit = '%', better: 'lower' | 'higher' = 'lower'): MeasureColumn {
  return { name, definition, unit, kind: 'score', better };
}

export function editionTables(all: RecordRow[], en: RecordRow[], clone: boolean, resolve: Resolve, retrieved: string) {
  const setting = clone ? 'Voice cloning' : 'Fixed voice';
  const suffix = clone ? 'cloning' : 'fixed';
  const rows: LeaderboardRow[] = [];
  const tables: MeasureTable[] = [];
  const matching = new Map(all.filter(r => r.parts[0] !== null).map(r => [r.label, r]));
  check(matching.size === en.length && en.length > 0, 'English coverage');
  for (const entry of en) {
    const other = matching.get(entry.label);
    check(other && entry.link === other.link && entry.score === other.parts[0] && entry.utmos !== null, 'English results');
  }
  for (const entry of all) {
    if (entry.rank === null) continue;
    const metrics: Record<string, number> = { averageRtfx: entry.rtfx, languagesScored: entry.count };
    if (entry.sim !== null) metrics.averageSim = entry.sim;
    if (entry.utmos !== null) metrics.utmosEn = entry.utmos;
    if (entry.komos !== null) metrics.komosKo = entry.komos;
    LANGUAGE_SPECS.forEach(([, , , key], i) => { metrics[key] = entry.parts[i]!; });
    rows.push({ model: entry.label, score: entry.score, setting, link: entry.link,
      params: entry.params, license: entry.license, metrics });
  }
  check(rows.length > 0, 'full language results');
  function table(key: string, title: string, condition: string, columns: MeasureColumn[], entries: RecordRow[],
    values: (row: RecordRow) => (number | null)[], displayDecimals = 2) {
    const entriesWithValues: MeasureRow[] = [];
    for (const row of entries) {
      const cells = values(row);
      if (cells.every(v => v === null)) continue;
      const model = resolve(row.label);
      entriesWithValues.push({ label: row.label, ...(model && { model }), setting, values: cells });
    }
    check(entriesWithValues.length > 0, key);
    tables.push({
      key: 'open-tts-111-' + key + '-' + suffix, title: title + ' (' + setting.toLowerCase() + ')',
      source: url, locator: 'December 23, 2026, version 1.11.1, ' + setting.toLowerCase(),
      retrieved, condition, displayDecimals, columns, rows: entriesWithValues,
    });
  }
  const simCol = score('Speaker similarity', 'Similarity to the reference voice on the board’s scale.', 'score', 'higher');
  table('english', 'English results', clone
    ? 'The board compares English speech with a reference voice. Gradium hard sentences apply only to fixed voices.'
    : 'The English ranking uses the five test sets that support a fixed voice, including Gradium hard sentences.', [
    stat('Rank', 'Position in the publisher’s English ranking.', 'count'),
    score('English WER', 'English word error rate across the applicable test sets.'),
    stat('RTFx', 'Seconds of audio generated per second of compute.', 'speedup'),
    score('UTMOS', 'Predicted naturalness of English speech.', 'score', 'higher'), ...(clone ? [simCol] : []),
  ], en, r => [r.rank, r.score, r.rtfx, r.utmos, ...(clone ? [r.sim] : [])]);

  table('coverage', 'Language coverage and reported means',
    'Each mean covers the languages with results for that entry. The publisher gives a rank only for complete coverage of all 36 languages.', [
    stat('Tested', 'Number of languages with a reported error rate.', 'count'),
    stat('Mean error', 'Mean transcription error rate over the tested languages.', '%'),
    stat('Mean RTFx', 'Seconds of audio per second of compute across tested languages.', 'speedup'),
    ...(clone ? [stat('Mean similarity', simCol.definition, 'score')] : []),
    stat('Supported', 'Language count in the publisher’s model description.', 'count'),
    stat('Parameters', 'Model size in billions of parameters.', 'billions'),
    stat('Checkpoint', 'Size of the saved model in gigabytes.', 'gb'),
  ], all, r => [r.count, r.score, r.rtfx, ...(clone ? [r.sim] : []), r.declared, r.params, r.gb], 6);

  // English already appears in its own table. Keep the remaining languages in source order.
  for (let start = 1; start < languages.length; start += 12) {
    const group = LANGUAGE_SPECS.slice(start, start + 12);
    const columns = group.map(([, name, kind]) => score(name + ' ' + kind,
      (kind === 'WER' ? 'Word' : 'Character') + ' error rate for ' + name + '.'));
    table('languages-' + start, group[0][1] + ' through ' + group.at(-1)![1],
      'The publisher reports word or character error rates separately for each language. Blank cells indicate missing results.',
      columns, all, r => r.parts.slice(start, start + group.length));
  }
  return { rows, tables };
}
