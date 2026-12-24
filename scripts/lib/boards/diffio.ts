import { createHash } from 'node:crypto';
import { parseCsv } from '../util.ts';
import { tables, text } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

// The report abbreviates vendor names. Only the full labels identify the seven tested configurations.
const names = new Map([
  ['Original', 'Original'],
  ['Diffio 4.7 Pro', 'Diffio 4.7 Pro'],
  ['Diffio 4.7 Flash', 'Diffio 4.7 Flash'],
  ['Adobe Podcast Enhance Speech v2', 'Adobe Podcast'],
  ['Cleanvoice', 'Cleanvoice'],
  ['Auphonic (Speech Isolation)', 'Auphonic'],
  ['ElevenLabs Voice Isolator', 'ElevenLabs'],
  ['Descript Studio Sound', 'Descript Studio Sound'],
]);

export const recordingGroups = {
  'archived-sermon': ['Archived sermons', 29],
  'echo-room': ['Echoey rooms', 5],
  'phone-and-remote-call': ['Phone and remote calls', 3],
  'outdoor-wind-and-traffic': ['Wind and traffic', 7],
  'crowd-and-chatter': ['Crowds and chatter', 5],
  'hum-machines-distortion': ['Hum, machines and distortion', 4],
  'music-bed': ['Narration over music', 1],
  'archival-recording': ['Historic recordings', 5],
} as const;
const groups = Object.entries(recordingGroups);
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Diffio: ' + message);
}
function number(s: string): number {
  check(/^-?\d+(?:\.\d+)?$/.test(s) && Number.isFinite(Number(s)), 'expected a number');
  return Number(s);
}
function runDate(source: string) {
  return source === 'Original' ? '' : source.startsWith('Diffio ') ? '2026-11-03' : '2026-10-22';
}

// The DOI and the nine detailed tables refer to one release. Review all three CSVs together before changing releases.
export function checkRelease(clips: string, overall: string, breakdown: string) {
  const sha256 = (body: string) => createHash('sha256').update(body).digest('hex');
  check(sha256(clips) === '06b357b30bf6b7f47cae539ab6ad1aab2e88780c05c1ab3aeb2adf2443b5a75e' &&
    sha256(overall) === '4e8c866c0cd4916dfb32b8230905fd7f9405e17b4b7cbdf9add4810c3bef0423' &&
    sha256(breakdown) === 'a1c7da4bf182759ac709b14800a2e1cd48c604372787a166c79fbb89a164b4ab',
  'scores changed since the November 3 release');
}

// Each clip has one input and seven outputs. WER can exceed 100% when the recognizer inserts words.
export function checkRecordings(csv: string) {
  const recordings = new Map<string, { group: string; duration: number; name: string; entries: Map<string, [number, number]> }>();
  for (const r of parseCsv(csv)) {
    check(r.clip_id && names.has(r.source) && r.run_date === runDate(r.source), 'unexpected clip, setting or run date');
    const duration = number(r.duration_seconds);
    check(r.recording && duration > 0 && duration <= 30, 'invalid clip duration or title');
    let clip = recordings.get(r.clip_id);
    if (!clip) {
      clip = { group: r.group, duration, name: r.recording, entries: new Map() };
      recordings.set(r.clip_id, clip);
    }
    check(clip.group === r.group && clip.duration === duration && clip.name === r.recording &&
      !clip.entries.has(r.source), 'duplicate or inconsistent recording');
    const similarity = number(r.estimated_speaker_similarity);
    check(number(r.word_error_percent) >= 0 && similarity >= 0 && similarity <= 1, 'invalid clip metrics');
    clip.entries.set(r.source, [number(r.scoreq), number(r.scoreq_gain)]);
  }
  const clips = [...recordings.values()];
  check(clips.length === 59 && groups.every(([group, [, n]]) => clips.filter(c => c.group === group).length === n),
    'unexpected recording groups');
  check(Math.abs(clips.reduce((sum, c) => sum + c.duration, 0) - 1712.95) < 1e-6, 'changed source duration');
  for (const { entries } of clips) {
    check(entries.size === names.size, 'missing clip setting');
    const [input, baselineGain] = entries.get('Original')!;
    check(baselineGain === 0, 'nonzero input gain');
    for (const [quality, gain] of entries.values()) check(Math.abs(quality - input - gain) < 0.0011, 'inconsistent gain');
  }
  return clips;
}

type Summary = Record<string, string>;
function interval(r: Summary, key: string) {
  const value = number(r[key]), low = number(r[key + '_low95']), high = number(r[key + '_high95']);
  check(low <= value && value <= high, 'inconsistent interval for ' + key);
  return { value, low, high };
}
function compareCount(cell: string, prefix: string) {
  check(cell.startsWith(prefix + ' '), 'unexpected comparison unit');
  const counts = cell.slice(prefix.length + 1).match(/^Better on (\d+), worse on (\d+), tied on (\d+)$/);
  check(counts, 'missing comparison counts');
  const [win, loss, tie] = counts.slice(1).map(Number);
  check(win + loss + tie === 59, 'incomplete comparison');
  return [win, loss, tie];
}
function matches(s: string, value: number, suffix = '') {
  check(s.endsWith(suffix), 'wrong unit');
  check(Math.abs(number(s.slice(0, s.length - suffix.length).replace(/^\+/, '')) - value) <= 0.005001,
    'report and summary disagree');
}

export function diffioRows(html: string, overall: string, breakdown: string, clips: ReturnType<typeof checkRecordings>): LeaderboardRow[] {
  const content = text(html);
  check(content.includes('Updated November 3, 2026') && content.includes('5 hours of audio per month') &&
    content.includes('Wins, losses and ties against Diffio 4.7 Pro'), 'changed release, plan volume or reference');
  const all = tables(html).map(t => t.map(row => row.map(c => c.text)));
  function table(header: string, n: number) {
    const found = all.filter(t => t[0]?.join('|') === header);
    check(found.length === 1 && found[0].length === n + 1, 'missing or ambiguous table ' + header);
    return found[0].slice(1);
  }
  const scores = table('Recording|WER ↓|SCOREQ ↑ Gain|Gain ↑|Voice match ↑', 8);
  const intervals = table('Recording|Word error rate|SCOREQ gain|Voice match', 8);
  const settings = table('Tool|Settings', 7);
  const pairs = table('Tool|Word error rate|SCOREQ', 6);
  const prices = table('Tool and plan|Gain|WER|Rate', 7);
  const summaries = parseCsv(overall), parts = parseCsv(breakdown);
  check(summaries.length === 8 && parts.length === 8 * groups.length, 'incomplete summary');
  const result: LeaderboardRow[] = [];
  for (const [source, label] of names) {
    const hits = summaries.filter(r => r.source === source);
    check(hits.length === 1 && hits[0].recordings === '59', 'missing or duplicate summary for ' + source);
    const r = hits[0], gain = interval(r, 'scoreq_gain'), quality = number(r.scoreq);
    const wer = interval(r, 'word_error_percent'), voice = interval(r, 'estimated_speaker_similarity');
    const values = scores.find(v => v[0] === label);
    check(values && values.length === 5 && voice.low >= 0 && voice.high <= 1 && wer.low >= 0, 'invalid results for ' + source);
    matches(values[1], wer.value, '%');
    matches(values[2].split(' ')[0], quality);
    matches(values[4], voice.value);
    const bounds = intervals.find(v => v[0] === (source === 'Original' ? 'Original recording' : label));
    check(bounds, 'missing interval row');
    for (const [i, [metric, title, suffix]] of ([
      [wer, 'Word error rate', '%'], [gain, 'SCOREQ gain', ''], [voice, 'Voice match', ''],
    ] as const).entries()) {
      if (source === 'Original' && metric === gain) continue;
      const cell = bounds[i + 1];
      check(cell?.startsWith(title + ' '), 'unexpected interval label');
      const pair = cell.slice(title.length + 1).split(' to ');
      check(pair.length === 2, 'invalid interval');
      matches(pair[0], metric.low, suffix);
      matches(pair[1], metric.high, suffix);
    }
    const metrics: Record<string, number> = {
      scoreq: quality, wordErrorRate: wer.value, werLow: wer.low, werHigh: wer.high,
      voiceMatch: voice.value, voiceLow: voice.low, voiceHigh: voice.high,
    };
    for (const [group, [, count]] of groups) {
      const subset = parts.filter(p => p.source === source && p.group === group);
      check(subset.length === 1 && number(subset[0].recordings) === count, 'missing or duplicate subgroup');
      metrics[group] = number(subset[0].scoreq_gain);
    }
    if (source === 'Original') {
      check(gain.value === 0 && gain.low === 0 && gain.high === 0 && values[3] === '–' && bounds[2] === 'SCOREQ gain –', 'baseline changed');
      continue;
    }
    matches(values[3], gain.value);
    const price = prices.find(p => p[0].replace(/^\d+ /, '').startsWith(label + ' '));
    check(price && /^\$\d+(?:\.\d+)?\/h$/.test(price[3]), 'missing hourly rate');
    matches(price[1], gain.value);
    matches(price[2], wer.value, '%');
    metrics.hourlyRate = number(price[3].slice(1, -2));
    check(metrics.hourlyRate > 0, 'invalid paid hourly rate');
    if (source !== 'Diffio 4.7 Pro') {
      const p = pairs.find(v => v[0] === label);
      check(p, 'missing paired comparison');
      [metrics.werWins, metrics.werLosses, metrics.werTies] = compareCount(p[1], 'Word error rate');
      [metrics.qualityWins, metrics.qualityLosses, metrics.qualityTies] = compareCount(p[2], 'SCOREQ');
      if (source === 'Diffio 4.7 Flash') {
        // The original counts used full precision. The publisher now tabulates rounded scores
        // and identifies the only tie as a Flash win before rounding.
        const recording = 'Fish and Wildlife Service interview in wind';
        const leads = clips.map(({ entries }) => entries.get(source)![0] - entries.get('Diffio 4.7 Pro')![0]);
        const ties = clips.filter((_, i) => leads[i] === 0);
        check(metrics.qualityWins === 36 && metrics.qualityTies === 1 && leads.filter(d => d > 0).length === 36 &&
          ties.length === 1 && ties[0].name === recording && ties[0].entries.get(source)![0] === 4.697 &&
          content.includes('On the ' + recording + ', Flash and Pro tie at 4.697. Before rounding, Flash led by less than 0.001.'),
        'changed rounded Flash comparison');
        metrics.qualityWins++;
        metrics.qualityTies--;
      }
    }
    const setup = settings.find(v => v[0] === source);
    check(setup?.[1]?.startsWith('Settings ') && setup[1].length > 9, 'missing setting for ' + source);
    result.push({ model: source, score: gain.value, low: gain.low, high: gain.high, date: runDate(source), metrics });
  }
  return result;
}
